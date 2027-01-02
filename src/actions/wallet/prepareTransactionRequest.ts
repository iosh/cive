import {
  Eip1559FeesNotSupportedError,
  type GetTransactionRequestKzgParameter,
  MaxFeePerGasTooLowError,
} from 'viem'
import {
  type ParseAccountErrorType,
  parseAccount,
} from '../../accounts/index.js'
import type { Account, Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { AccountNotFoundErrorType } from '../../errors/account.js'
import type { DeriveAccount, GetAccountParameter } from '../../types/account.js'
import type { Block, EpochNumber } from '../../types/block.js'
import type {
  Chain,
  DeriveChain,
  GetChainParameter,
} from '../../types/chain.js'
import type { FeeValues } from '../../types/fee.js'
import type {
  TransactionRequest,
  TransactionRequestEIP1559,
  TransactionRequestEIP2930,
  TransactionRequestLegacy,
  TransactionSerializable,
} from '../../types/transaction.js'
import type {
  ExactPartial,
  IsNever,
  Prettify,
  RequiredBy,
  UnionOmit,
} from '../../types/utils.js'
import type { FormattedTransactionRequest } from '../../utils/formatters/transactionRequest.js'
import { getAction } from '../../utils/getAction.js'
import {
  type AssertRequestErrorType,
  assertRequest,
} from '../../utils/transaction/assertRequest.js'
import {
  type GetTransactionType,
  getTransactionType,
} from '../../utils/transaction/getTransactionType.js'
import { internal_estimateFeesPerGas } from '../public/estimateFeesPerGas.js'
import {
  type EstimateGasAndCollateralErrorType,
  estimateGasAndCollateral,
} from '../public/estimateGasAndCollateral.js'
import { getBlock as getBlock_ } from '../public/getBlock.js'
import type { GetBlocksByEpochErrorType } from '../public/getBlocksByEpoch.js'
import { type GetChainIdErrorType, getChainId } from '../public/getChainId.js'
import { getEpochNumber } from '../public/getEpochNumber.js'
import { getNextNonce } from '../public/getNextNonce.js'

export const defaultParameters = [
  'chainId',
  'fees',
  'gas',
  'nonce',
  'type',
  'epochHeight',
  'storageLimit',
] as const

export type PrepareTransactionRequestParameterType =
  | 'chainId'
  | 'fees'
  | 'gas'
  | 'nonce'
  | 'type'
  | 'epochHeight'
  | 'storageLimit'

type ParameterTypeToParameters<
  parameterType extends PrepareTransactionRequestParameterType,
> = parameterType extends 'fees' ? keyof FeeValues : parameterType

// Require only the fees used by this branch of the transaction union.
type PreparedRequest<
  request,
  fields extends keyof request,
> = request extends unknown
  ? RequiredBy<
      request,
      { [key in fields]: request[key] extends undefined ? never : key }[fields]
    >
  : never

export type PrepareTransactionRequestRequest<
  chain extends Chain | undefined = Chain | undefined,
  chainOverride extends Chain | undefined = Chain | undefined,
  ///
  _derivedChain extends Chain | undefined = DeriveChain<chain, chainOverride>,
> = UnionOmit<FormattedTransactionRequest<_derivedChain>, 'from'> &
  GetTransactionRequestKzgParameter & {
    parameters?: readonly PrepareTransactionRequestParameterType[] | undefined
  }

export type PrepareTransactionRequestParameters<
  chain extends Chain | undefined = Chain | undefined,
  account extends Account | undefined = Account | undefined,
  chainOverride extends Chain | undefined = Chain | undefined,
  accountOverride extends Account | Address | undefined =
    | Account
    | Address
    | undefined,
  request extends PrepareTransactionRequestRequest<
    chain,
    chainOverride
  > = PrepareTransactionRequestRequest<chain, chainOverride>,
> = request &
  GetAccountParameter<account, accountOverride, false> &
  GetChainParameter<chain, chainOverride> &
  GetTransactionRequestKzgParameter<request> & { chainId?: number | undefined }

export type PrepareTransactionRequestReturnType<
  chain extends Chain | undefined = Chain | undefined,
  account extends Account | undefined = Account | undefined,
  chainOverride extends Chain | undefined = Chain | undefined,
  accountOverride extends Account | Address | undefined =
    | Account
    | Address
    | undefined,
  request extends PrepareTransactionRequestRequest<
    chain,
    chainOverride
  > = PrepareTransactionRequestRequest<chain, chainOverride>,
  ///
  _derivedAccount extends Account | Address | undefined = DeriveAccount<
    account,
    accountOverride
  >,
  _derivedChain extends Chain | undefined = DeriveChain<chain, chainOverride>,
  // If fees can be omitted, the block may determine the transaction type.
  _transactionType = request extends
    | { type: string }
    | { gasPrice: bigint }
    | { maxFeePerGas: bigint }
    | { maxPriorityFeePerGas: bigint }
    ? GetTransactionType<request>
    : unknown,
  _transactionRequest extends TransactionRequest =
    | (_transactionType extends 'legacy' ? TransactionRequestLegacy : never)
    | (_transactionType extends 'eip1559' ? TransactionRequestEIP1559 : never)
    | (_transactionType extends 'eip2930' ? TransactionRequestEIP2930 : never),
> = Prettify<
  PreparedRequest<
    Extract<
      UnionOmit<FormattedTransactionRequest<_derivedChain>, 'from'> &
        (_derivedChain extends Chain
          ? { chain: _derivedChain }
          : { chain?: undefined }) &
        (_derivedAccount extends Account
          ? { account: _derivedAccount; from: Address }
          : { account?: undefined; from?: undefined }),
      IsNever<_transactionRequest> extends true
        ? unknown
        : ExactPartial<_transactionRequest>
    > & { chainId?: number | undefined },
    ParameterTypeToParameters<
      request['parameters'] extends readonly PrepareTransactionRequestParameterType[]
        ? request['parameters'][number]
        : (typeof defaultParameters)[number]
    >
  >
>

export type PrepareTransactionRequestErrorType =
  | AccountNotFoundErrorType
  | AssertRequestErrorType
  | ParseAccountErrorType
  | GetBlocksByEpochErrorType
  | GetChainIdErrorType
  | EstimateGasAndCollateralErrorType

export async function prepareTransactionRequest<
  chain extends Chain | undefined,
  account extends Account | undefined,
  const request extends PrepareTransactionRequestRequest<chain, chainOverride>,
  accountOverride extends Account | Address | undefined = undefined,
  chainOverride extends Chain | undefined = undefined,
>(
  client: Client<Transport, chain, account>,
  args: PrepareTransactionRequestParameters<
    chain,
    account,
    chainOverride,
    accountOverride,
    request
  >,
): Promise<
  PrepareTransactionRequestReturnType<
    chain,
    account,
    chainOverride,
    accountOverride,
    request
  >
> {
  const {
    account: account_ = client.account,
    chain,
    chainId,
    gas,
    nonce,
    parameters = defaultParameters,
    type,
    epochHeight,
    storageLimit,
    to,
    data,
    accessList,
  } = args

  const account = account_ ? parseAccount(account_) : undefined

  const request = {
    ...args,
    ...(account ? { from: account.address } : {}),
    to,
    data,
    accessList,
  }

  // Object spread skips inherited and non-enumerable fees. Capture them
  // before estimation without reading an enumerable getter a second time.
  for (const key of [
    'gasPrice',
    'maxFeePerGas',
    'maxPriorityFeePerGas',
  ] as const)
    if (!(key in request) && key in args) request[key] = args[key]

  let block: Block | undefined
  async function getBlock(epochNumber: EpochNumber): Promise<Block> {
    if (block) return block
    block = await getAction(
      client,
      getBlock_,
      'getBlock',
    )({ epochNumber: epochNumber })
    return block
  }

  if (parameters.includes('nonce') && typeof nonce === 'undefined' && account) {
    /**
     * The execution of conflux transactions will be delayed for several seconds.
     * During this period, the nonce obtained by getNextNonce will still be old,
     * while txPoolNextNonce will provide the correct nonce.
     * but not all RPC nodes support txPoolNextNonce.
     */

    request.nonce = await getAction(
      client,
      getNextNonce,
      'getNextNonce',
    )({
      address: account.address,
    })
  }

  if (parameters.includes('chainId')) {
    if (chain) {
      request.chainId = chain.id
    } else if (typeof chainId !== 'undefined') {
      request.chainId = chainId
    } else {
      request.chainId = await getAction(client, getChainId, 'getChainId')({})
    }
  }

  if (parameters.includes('epochHeight')) {
    if (typeof epochHeight !== 'undefined') {
      request.epochHeight = epochHeight
    } else {
      request.epochHeight = await getAction(
        client,
        getEpochNumber,
        'getEpochNumber',
      )({ cacheTime: 0 })
    }
  }

  if (
    (parameters.includes('fees') || parameters.includes('type')) &&
    typeof type === 'undefined'
  ) {
    try {
      request.type = getTransactionType(
        request as TransactionSerializable,
      ) as any
    } catch {
      // infer type from block
      const block = await getBlock(request.epochHeight!)
      request.type =
        typeof block?.baseFeePerGas === 'bigint' ? 'eip1559' : 'legacy'
    }
  }

  if (
    (parameters.includes('gas') && typeof gas === 'undefined') ||
    (parameters.includes('storageLimit') && typeof storageLimit === 'undefined')
  ) {
    const { gasLimit, storageCollateralized } = await getAction(
      client,
      estimateGasAndCollateral,
      'estimateGasAndCollateral',
    )({
      ...request,
      account: account
        ? { address: account.address, type: 'json-rpc' }
        : undefined,
    })

    if (parameters.includes('gas') && typeof gas === 'undefined') {
      request.gas = gasLimit
    }
    if (
      parameters.includes('storageLimit') &&
      typeof storageLimit === 'undefined'
    ) {
      request.storageLimit = storageCollateralized
    }
  }

  if (parameters.includes('fees')) {
    if (request.type !== 'legacy' && request.type !== 'eip2930') {
      // EIP-1559 fees
      if (
        typeof request.maxFeePerGas === 'undefined' ||
        typeof request.maxPriorityFeePerGas === 'undefined'
      ) {
        const block = await getBlock(request.epochHeight!)
        const { maxFeePerGas, maxPriorityFeePerGas } =
          await internal_estimateFeesPerGas(client, {
            block: block as Block,
            chain,
            request: request as PrepareTransactionRequestParameters,
          })

        if (
          typeof request.maxPriorityFeePerGas === 'undefined' &&
          typeof request.maxFeePerGas !== 'undefined' &&
          request.maxFeePerGas < maxPriorityFeePerGas
        )
          throw new MaxFeePerGasTooLowError({
            maxPriorityFeePerGas,
          })

        // A chain may estimate both fees even when the caller supplied one.
        request.maxPriorityFeePerGas ??= maxPriorityFeePerGas
        request.maxFeePerGas ??= maxFeePerGas
      }
    } else {
      // Legacy fees
      if (
        typeof request.maxFeePerGas !== 'undefined' ||
        typeof request.maxPriorityFeePerGas !== 'undefined'
      )
        throw new Eip1559FeesNotSupportedError()

      if (typeof request.gasPrice === 'undefined') {
        const block = await getBlock(request.epochHeight!)
        const { gasPrice: gasPrice_ } = await internal_estimateFeesPerGas(
          client,
          {
            block: block as Block,
            chain,
            request: request as PrepareTransactionRequestParameters,
            type: 'legacy',
          },
        )
        request.gasPrice = gasPrice_
      }
    }
  }

  assertRequest(request)

  delete request.parameters

  return request as any
}
