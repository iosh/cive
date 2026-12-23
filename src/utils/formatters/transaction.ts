import { type Hex, hexToNumber } from 'viem'
import type { EpochTag } from '../../types/block.js'
import type {
  Chain,
  ExtractChainFormatterExclude,
  ExtractChainFormatterReturnType,
} from '../../types/chain.js'
import type { RpcTransaction } from '../../types/rpc.js'
import type { Transaction, TransactionType } from '../../types/transaction.js'
import type { UnionLooseOmit } from '../../types/utils.js'

type TransactionPendingDependencies = 'blockHash'

export const transactionType = {
  '0x0': 'legacy',
  '0x1': 'eip2930',
  '0x2': 'eip1559',
} as const satisfies Record<Hex, TransactionType>

export type FormattedTransaction<
  TChain extends Chain | undefined = undefined,
  TEpochTag extends EpochTag | undefined = undefined,
  _FormatterReturnType = ExtractChainFormatterReturnType<
    TChain,
    'transaction',
    Transaction
  >,
  _ExcludedPendingDependencies extends string = TransactionPendingDependencies &
    ExtractChainFormatterExclude<TChain, 'transaction'>,
> = UnionLooseOmit<_FormatterReturnType, TransactionPendingDependencies> & {
  [_K in _ExcludedPendingDependencies]: never
} & Pick<
    Transaction<
      bigint,
      number,
      TEpochTag extends 'latest_state' ? false : true
    >,
    TransactionPendingDependencies
  >

export function formatTransaction(transaction: RpcTransaction) {
  const _transaction = {
    ...transaction,
    blockHash: transaction.blockHash || null,
    chainId: transaction.chainId ? hexToNumber(transaction.chainId) : undefined,
    contractCreated: transaction.contractCreated || null,
    epochHeight: transaction.epochHeight
      ? BigInt(transaction.epochHeight)
      : null,
    gas: BigInt(transaction.gas),
    gasPrice: transaction.gasPrice ? BigInt(transaction.gasPrice) : undefined,
    nonce: transaction.nonce ? Number(transaction.nonce) : undefined,
    status: transaction.status ? BigInt(transaction.status) : null,
    storageLimit: BigInt(transaction.storageLimit),
    to: transaction.to || null,
    transactionIndex: transaction.transactionIndex
      ? Number(transaction.transactionIndex)
      : null,
    v: BigInt(transaction.v),
    value: BigInt(transaction.value),
    maxFeePerGas: transaction.maxFeePerGas
      ? BigInt(transaction.maxFeePerGas)
      : undefined,
    maxPriorityFeePerGas: transaction.maxPriorityFeePerGas
      ? BigInt(transaction.maxPriorityFeePerGas)
      : undefined,
    type: transaction.type
      ? (transactionType as any)[transaction.type]
      : undefined,
  } as Transaction

  const yParity = transaction.yParity
    ? Number(transaction.yParity)
    : _transaction.v === 0n || _transaction.v === 1n
      ? Number(_transaction.v)
      : undefined

  if (_transaction.type === 'legacy') {
    delete _transaction.accessList
    delete _transaction.maxFeePerGas
    delete _transaction.maxPriorityFeePerGas
    delete _transaction.yParity
  } else if (typeof yParity !== 'undefined') {
    _transaction.yParity = yParity
  }
  if (_transaction.type === 'eip2930') {
    delete _transaction.maxFeePerGas
    delete _transaction.maxPriorityFeePerGas
  }

  return _transaction
}
