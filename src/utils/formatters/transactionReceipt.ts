import type {
  Chain,
  ExtractChainFormatterReturnType,
} from '../../types/chain.js'
import type { RpcEpochReceipt, RpcTransactionReceipt } from '../../types/rpc.js'
import type { TransactionReceipt } from '../../types/transaction.js'
import type { ExactPartial } from '../../types/utils.js'
import { formatLog } from './log.js'
import { transactionType } from './transaction.js'

export type FormattedTransactionReceipt<
  TChain extends Chain | undefined = undefined,
> = ExtractChainFormatterReturnType<
  TChain,
  'transactionReceipt',
  TransactionReceipt
>

export const receiptOutcomeStatuses = {
  '0x0': 'success',
  '0x1': 'failed',
  '0x2': 'skipped',
} as const

const evmOutcomeStatuses = {
  '0x0': 'failed',
  '0x1': 'success',
  '0xff': 'skipped',
} as const

export function formatTransactionReceipt(
  transactionReceipt: ExactPartial<RpcTransactionReceipt | RpcEpochReceipt>,
) {
  const { space, outcomeStatus } = transactionReceipt
  const statuses: Partial<
    Record<
      RpcEpochReceipt['outcomeStatus'],
      TransactionReceipt['outcomeStatus']
    >
  > = space === 'evm' ? evmOutcomeStatuses : receiptOutcomeStatuses

  const receipt = {
    ...transactionReceipt,
    to: transactionReceipt.to ?? null,
    index: transactionReceipt.index ? BigInt(transactionReceipt.index) : null,
    epochNumber: transactionReceipt.epochNumber
      ? BigInt(transactionReceipt.epochNumber)
      : null,
    gasUsed: transactionReceipt.gasUsed
      ? BigInt(transactionReceipt.gasUsed)
      : null,
    ...(transactionReceipt.accumulatedGasUsed
      ? { accumulatedGasUsed: BigInt(transactionReceipt.accumulatedGasUsed) }
      : {}),
    gasFee: transactionReceipt.gasFee
      ? BigInt(transactionReceipt.gasFee)
      : null,
    storageCollateralized: transactionReceipt.storageCollateralized
      ? BigInt(transactionReceipt.storageCollateralized)
      : null,
    storageReleased: transactionReceipt.storageReleased
      ? transactionReceipt.storageReleased.map((item) => ({
          ...item,
          collaterals: item.collaterals ? BigInt(item.collaterals) : null,
        }))
      : [],
    outcomeStatus: outcomeStatus ? statuses[outcomeStatus] : null,
    logs: transactionReceipt.logs
      ? transactionReceipt.logs.map((log) => formatLog(log))
      : [],
    burntGasFee: transactionReceipt.burntGasFee
      ? BigInt(transactionReceipt.burntGasFee)
      : null,
    effectiveGasPrice: transactionReceipt.effectiveGasPrice
      ? BigInt(transactionReceipt.effectiveGasPrice)
      : null,
    type: transactionReceipt.type
      ? transactionType[
          transactionReceipt.type as keyof typeof transactionType
        ] || transactionReceipt.type
      : null,
  } as TransactionReceipt

  return receipt
}

export function formatTransactionReceipts(
  transactionReceipts: ExactPartial<RpcEpochReceipt>[][],
) {
  return transactionReceipts.map((item) => item.map(formatTransactionReceipt))
}
