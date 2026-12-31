import {
  type AssertRequestErrorType,
  BaseError,
  ClientChainNotConfiguredError,
  type DecodeFunctionResultErrorType,
  type EncodeFunctionDataErrorType,
  type GetChainContractAddressErrorType,
  type Hex,
  type NumberToHexErrorType,
  RawContractError,
  decodeFunctionResult,
  multicall3Abi,
} from 'viem'
import type { GetCallErrorReturnType, RequestErrorType } from 'viem/utils'
import type { Account, Address } from '../../accounts/types.js'
import {
  type ParseAccountErrorType,
  parseAccount,
} from '../../accounts/utils/parseAccount.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import { aggregate3Signature } from '../../constants/contract.js'
import type { ErrorType } from '../../errors/utils.js'
import type { BlockHashOrEpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { RpcTransactionRequest } from '../../types/rpc.js'
import type { TransactionRequest } from '../../types/transaction.js'
import type { ExactPartial, UnionOmit } from '../../types/utils.js'
import { encodeFunctionData } from '../../utils/abi/encodeFunctionData.js'
import { getChainContractAddress } from '../../utils/chain/getChainContractAddress.js'
import { ChainDoesNotSupportContract } from '../../utils/errors/chain.js'
import { getCallError } from '../../utils/errors/getCallError.js'
import {
  type FormattedTransactionRequest,
  formatTransactionRequest,
} from '../../utils/formatters/transactionRequest.js'
import {
  type CreateBatchSchedulerErrorType,
  createBatchScheduler,
} from '../../utils/promise/createBatchScheduler.js'
import { formatEpochParameter } from './internal/formatEpochParameter.js'

export type FormattedCall<
  TChain extends Chain | undefined = Chain | undefined,
> = FormattedTransactionRequest<TChain>

export type CallParameters<
  TChain extends Chain | undefined = Chain | undefined,
> = UnionOmit<FormattedCall<TChain>, 'from'> & {
  account?: Account | Address | undefined
  batch?: boolean | undefined
} & BlockHashOrEpochNumber

export type CallReturnType = { data: Hex | undefined }

export type CallErrorType = GetCallErrorReturnType<
  | ParseAccountErrorType
  | AssertRequestErrorType
  | NumberToHexErrorType
  | ScheduleMulticallErrorType
  | RequestErrorType
>

export async function call<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  args: CallParameters<TChain>,
): Promise<CallReturnType> {
  const {
    account: account_ = client.account,
    accessList,
    batch = Boolean(client.batch?.multicall),
    epochHeight,
    data,
    gas,
    gasPrice,
    storageLimit,
    maxFeePerGas,
    maxPriorityFeePerGas,
    nonce,
    to,
    type,
    value,
  } = args
  const account = account_ ? parseAccount(account_) : undefined

  try {
    const epoch = formatEpochParameter(args)

    const chainFormat = client.chain?.formatters?.transactionRequest?.format
    const format = chainFormat || formatTransactionRequest

    const request: ExactPartial<RpcTransactionRequest> = format({
      accessList,
      from: account?.address,
      data,
      epochHeight,
      gas,
      gasPrice,
      maxFeePerGas,
      maxPriorityFeePerGas,
      nonce,
      to,
      type,
      value,
      storageLimit,
    } as TransactionRequest)
    // A block hash alone cannot tell us whether Multicall3 was deployed yet.
    if (batch && typeof epoch === 'string' && shouldPerformMulticall(request)) {
      try {
        return await scheduleMulticall(client, {
          data: request.data,
          to: request.to,
          epoch,
          epochNumber: args.epochNumber,
        })
      } catch (err) {
        if (
          !(err instanceof ClientChainNotConfiguredError) &&
          !(err instanceof ChainDoesNotSupportContract)
        )
          throw err
      }
    }

    const response = await client.request({
      method: 'cfx_call',
      params: [request, epoch],
    })
    if (response === '0x') return { data: undefined }
    return { data: response }
  } catch (err) {
    getRevertErrorData(err)
    throw getCallError(err as ErrorType, {
      ...args,
      account,
      chain: client.chain,
    })
  }
}

// We only want to perform a scheduled multicall if:
// - The request has calldata,
// - The request has a target address,
// - The target address is not already the aggregate3 signature,
// - The request has no other properties (`nonce`, `gas`, etc cannot be sent with a multicall).
function shouldPerformMulticall(
  request: ExactPartial<RpcTransactionRequest>,
): request is { data: Hex; to: Address } {
  const { data, to, ...request_ } = request
  if (!data) return false
  if (data.startsWith(aggregate3Signature)) return false
  if (!to) return false
  if (
    Object.values(request_).filter((x) => typeof x !== 'undefined').length > 0
  )
    return false
  return true
}

type ScheduleMulticallParameters = {
  data: Hex
  epoch: Exclude<EpochTag, 'latest_mined'> | Hex
  epochNumber?: bigint | undefined
  to: Address
}

export type ScheduleMulticallErrorType =
  | GetChainContractAddressErrorType
  | CreateBatchSchedulerErrorType
  | EncodeFunctionDataErrorType
  | DecodeFunctionResultErrorType
  | ErrorType

async function scheduleMulticall(
  client: Client<Transport>,
  { data, epoch, epochNumber, to }: ScheduleMulticallParameters,
) {
  const { batchSize = 1024, wait = 0 } =
    typeof client.batch?.multicall === 'object' ? client.batch.multicall : {}
  if (!client.chain) throw new ClientChainNotConfiguredError()
  const multicallAddress = getChainContractAddress({
    epochNumber,
    chain: client.chain,
    contract: 'multicall3',
  })

  const { schedule } = createBatchScheduler({
    id: `${client.uid}.${epoch}`,
    wait,
    shouldSplitBatch(args) {
      const size = args.reduce((size, { data }) => size + (data.length - 2), 0)
      return size > batchSize * 2
    },
    fn: async (
      requests: {
        data: Hex
        to: Address
      }[],
    ) => {
      const calls = requests.map((request) => ({
        allowFailure: true,
        callData: request.data,
        target: request.to,
      }))

      const calldata = encodeFunctionData({
        abi: multicall3Abi,
        args: [calls],
        functionName: 'aggregate3',
      })

      const data = await client.request({
        method: 'cfx_call',
        params: [
          {
            data: calldata,
            to: multicallAddress,
          },
          epoch,
        ],
      })
      return decodeFunctionResult({
        abi: multicall3Abi,
        functionName: 'aggregate3',
        data: data || '0x',
      })
    },
  })

  const [{ returnData, success }] = await schedule({ data, to })

  if (!success) throw new RawContractError({ data: returnData })
  if (returnData === '0x') return { data: undefined }
  return { data: returnData }
}

export type GetRevertErrorDataErrorType = ErrorType

export function getRevertErrorData(err: unknown) {
  if (!(err instanceof BaseError)) return undefined
  const error = err.walk() as RawContractError
  return typeof error?.data === 'object' ? error.data?.data : error.data
}
