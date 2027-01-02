import { type Hex, keccak256 } from 'viem'
import type {
  TransactionSerializable,
  TransactionSerialized,
} from '../../types/transaction.js'
import { assertFeeCap } from '../../utils/transaction/assertTransaction.js'
import type { GetTransactionType } from '../../utils/transaction/getTransactionType.js'
import { copyTransactionForSigning } from '../../utils/transaction/getUnsignedTransactionFields.js'
import {
  type SerializeTransactionFn,
  serializeTransaction,
} from '../../utils/transaction/serializeTransaction.js'
import { sign } from './sign.js'

type DefaultSerializer = typeof serializeTransaction
type SerializerInput<serializer extends SerializeTransactionFn | undefined> =
  | Parameters<DefaultSerializer>[0]
  | Parameters<NonNullable<serializer>>[0]

/**
 * The default serializer accepts readonly access lists. A custom serializer
 * may require a writable list or additional fields.
 */
export type SignTransactionParameters<
  serializer extends
    | SerializeTransactionFn
    | undefined = SerializeTransactionFn,
  transaction extends SerializerInput<serializer> = SerializerInput<serializer>,
> = {
  privateKey: Hex
  /** Any signature on the transaction is discarded. */
  transaction: transaction
  /** Receives the new signature as a second argument on its second call. */
  serializer?: serializer | undefined
} & (
  | { serializer?: DefaultSerializer | undefined }
  | { transaction: Parameters<NonNullable<serializer>>[0] }
)

export type SignTransactionReturnType<
  serializer extends
    | SerializeTransactionFn
    | undefined = SerializeTransactionFn,
  transaction extends SerializerInput<serializer> = SerializerInput<serializer>,
> = serializer extends DefaultSerializer | undefined
  ? TransactionSerialized<GetTransactionType<transaction>>
  : Hex

/** Signs a Core Space transaction locally and returns its serialized bytes. */
export async function signTransaction<
  serializer extends SerializeTransactionFn | undefined = DefaultSerializer,
  transaction extends SerializerInput<serializer> = SerializerInput<serializer>,
>(
  parameters: SignTransactionParameters<serializer, transaction>,
): Promise<SignTransactionReturnType<serializer, transaction>> {
  const { privateKey, transaction, serializer: customSerializer } = parameters
  const serializer = customSerializer ?? serializeTransaction

  // A parsed transaction may carry an old signature. Both serializer calls
  // must use the same unsigned fields, even across the await.
  const unsigned = copyTransactionForSigning(transaction, {
    preserveExtensions: customSerializer !== undefined,
  }) as TransactionSerializable
  const signingPayload = serializer(unsigned)

  // Offline encoding accepts historical fee pairs. A new signature must
  // respect the fee cap, which encodes as zero when omitted.
  const { type, maxFeePerGas, maxPriorityFeePerGas } = unsigned
  if (type === undefined || type === 'eip1559')
    assertFeeCap(maxFeePerGas ?? 0n, maxPriorityFeePerGas)

  const signature = await sign({ hash: keccak256(signingPayload), privateKey })
  return serializer(unsigned, signature) as SignTransactionReturnType<
    serializer,
    transaction
  >
}
