import type { Signature } from '../../types/misc.js'
import type {
  TransactionSerializable,
  TransactionSerializableGeneric,
} from '../../types/transaction.js'

type TransactionField = Exclude<keyof TransactionSerializable, keyof Signature>

/**
 * Read the Core Space fields that make up the unsigned transaction.
 * Object spread would skip values supplied by prototype getters.
 */
export function getUnsignedTransactionFields(
  transaction: TransactionSerializableGeneric,
) {
  const fields = {
    type: transaction.type,
    gasPrice: transaction.gasPrice,
    maxFeePerGas: transaction.maxFeePerGas,
    maxPriorityFeePerGas: transaction.maxPriorityFeePerGas,
    accessList: transaction.accessList,
    nonce: transaction.nonce,
    gas: transaction.gas,
    to: transaction.to,
    value: transaction.value,
    storageLimit: transaction.storageLimit,
    epochHeight: transaction.epochHeight,
    data: transaction.data,
    chainId: transaction.chainId,
  } satisfies Record<TransactionField, unknown>

  // cfx_getTransactionByHash also returns the CIP-1559 cap as gasPrice.
  // Drop this alias only on signed transaction results. Equal prices on
  // an unsigned request still conflict.
  if (
    fields.type === 'eip1559' &&
    fields.gasPrice !== undefined &&
    fields.gasPrice === fields.maxFeePerGas &&
    fields.maxPriorityFeePerGas !== undefined &&
    hasRpcTransactionFields(transaction)
  )
    fields.gasPrice = undefined

  return fields
}

function hasRpcTransactionFields(transaction: TransactionSerializableGeneric) {
  // The RPC formatter produces own data properties. Inspect their descriptors
  // to reject undefined placeholders without invoking old signature getters.
  return ['hash', 'from', 'v', 'r', 's'].every(
    (key) => Object.getOwnPropertyDescriptor(transaction, key)?.value != null,
  )
}

/**
 * Capture signing fields before awaiting the chain ID or signature.
 * Only the access list and its storage keys need separate copies.
 */
export function copyTransactionForSigning(
  transaction: TransactionSerializableGeneric,
  options: {
    preserveExtensions: boolean
    exclude?: readonly string[] | undefined
  },
): TransactionSerializableGeneric {
  const fields = getUnsignedTransactionFields(transaction)
  if (fields.accessList !== undefined)
    fields.accessList = fields.accessList.map((entry) => {
      if (!options.preserveExtensions)
        return { address: entry.address, storageKeys: [...entry.storageKeys] }
      const { address, storageKeys, ...rest } = entry
      return { ...rest, address, storageKeys: [...storageKeys] }
    })

  if (!options.preserveExtensions) return fields

  // Copy enumerable extensions once, skipping the old signature and any
  // fields that were already read from the transaction.
  const excluded = ['r', 's', 'v', 'yParity', ...(options.exclude ?? [])]
  const keys = [
    ...Object.keys(transaction).filter(
      (key) => !Object.hasOwn(fields, key) && !excluded.includes(key),
    ),
    ...Object.getOwnPropertySymbols(transaction).filter((key) =>
      Object.prototype.propertyIsEnumerable.call(transaction, key),
    ),
  ]
  const source: Record<PropertyKey, unknown> = transaction
  return Object.fromEntries([
    ...Object.entries(fields).filter(([key]) => key in transaction),
    ...keys.map((key) => [key, source[key]]),
  ])
}
