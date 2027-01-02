import {
  FeeConflictError,
  IntegerOutOfRangeError,
  keccak256,
  maxUint64,
  maxUint256,
  padHex,
} from 'viem'
import { describe, expect, expectTypeOf, test } from 'vitest'
import { accounts } from '~test/src/constants.js'
import { sign } from '../../accounts/utils/sign.js'
import type {
  TransactionSerializableBase,
  TransactionSerializableEIP2930,
  TransactionSerializedEIP2930,
  TransactionSerializedLegacy,
} from '../../types/transaction.js'
import { InvalidAddressError } from '../errors/address.js'
import { parseGDrip } from '../unit/parseGDrip.js'
import { serializeTransaction } from './serializeTransaction.js'

const base = {
  to: 'cfxtest:aak39z1fdm02v71y33znvaxwthh99skcp2s48zasbp',
  nonce: 785,
  value: 0n,
  storageLimit: 100n,
  epochHeight: 100n,
  gas: 21000n,
} satisfies TransactionSerializableBase

test('gasPrice selects CIP-2930 only when an access list is present', () => {
  const tx = { chainId: 1, gasPrice: 1n }
  const legacy = serializeTransaction(tx)
  const typed = serializeTransaction({ ...tx, accessList: [] as const })
  expectTypeOf(legacy).toEqualTypeOf<TransactionSerializedLegacy>()
  expectTypeOf(typed).toEqualTypeOf<TransactionSerializedEIP2930>()
  expect(legacy).toBe('0xc9800180808080800180')
  expect(typed).toBe('0x63667801ca800180808080800180c0')

  // Both type and accessList are optional on TransactionSerializableEIP2930.
  const encode = (tx: TransactionSerializableEIP2930) =>
    serializeTransaction(tx)
  expectTypeOf(encode).returns.toEqualTypeOf<
    TransactionSerializedLegacy | TransactionSerializedEIP2930
  >()
  expect(encode(tx)).toBe(legacy)
  expect(encode({ ...tx, type: 'eip2930' })).toBe(typed)
})

test('an explicit signature overrides the one on the transaction', () => {
  const signature = { v: 0n, r: padHex('0x01'), s: padHex('0x02') }
  const tx = { type: 'eip1559', chainId: 1, ...signature, v: 1n } as const
  expect(serializeTransaction(tx, signature)).toBe(
    '0x63667802cfcb80808080808080800180c0800102',
  )
})

test('encodes historical CIP-1559 fees without applying current signing rules', () => {
  const tx = { chainId: 1, maxFeePerGas: 2n, maxPriorityFeePerGas: 3n }
  expect(serializeTransaction(tx)).toBe('0x63667802cb80030280808080800180c0')
})

test('enforces the Core Space integer widths before RLP encoding', () => {
  const tx = { chainId: 1, maxFeePerGas: 1n }
  for (const [field, value] of [
    ['storageLimit', maxUint64 + 1n],
    ['epochHeight', maxUint64 + 1n],
    ['gas', maxUint256 + 1n],
    ['value', maxUint256 + 1n],
    ['maxPriorityFeePerGas', maxUint256 + 1n],
  ] as const)
    expect(
      () => serializeTransaction({ ...tx, [field]: value }),
      field,
    ).toThrow(IntegerOutOfRangeError)
})

test('rejects malformed transaction fields before encoding', () => {
  const tx = { chainId: 1, gasPrice: 1n }
  expect(() => serializeTransaction({ ...tx, nonce: Number.NaN })).toThrow(
    'nonce',
  )
  // @ts-expect-error JavaScript callers can pass NaN, which is falsy like zero.
  expect(() => serializeTransaction({ ...tx, gas: Number.NaN })).toThrow(
    'safe integer',
  )
  expect(() => serializeTransaction({ ...tx, data: '0x123' })).toThrow('bytes')
  // @ts-expect-error An empty string is not a CIP-37 address.
  expect(() => serializeTransaction({ ...tx, to: '' })).toThrow(
    InvalidAddressError,
  )
  // @ts-expect-error An explicit signature must be complete.
  expect(() => serializeTransaction(tx, {})).toThrow('signature')
})

test('rejects mixed fee models on unsigned transactions, even with equal prices', () => {
  const tx = { chainId: 1, gasPrice: 1n }
  // @ts-expect-error Fee fields conflict even if the cap is zero.
  expect(() => serializeTransaction({ ...tx, maxFeePerGas: 0n })).toThrow(
    FeeConflictError,
  )
  const mixed = {
    ...tx,
    type: 'eip1559',
    maxFeePerGas: tx.gasPrice,
    maxPriorityFeePerGas: 0n,
    from: accounts[0].base32Address,
    hash: undefined,
    r: undefined,
    s: undefined,
    v: undefined,
  } as const
  // @ts-expect-error Equal fees on a new transaction still conflict.
  expect(() => serializeTransaction(mixed)).toThrow(FeeConflictError)
  // @ts-expect-error CIP-1559 transactions cannot carry a gas price.
  expect(() => serializeTransaction({ ...tx, type: 'eip1559' })).toThrow(
    'gasPrice',
  )
})

describe('1559', () => {
  const baseEip1559 = {
    ...base,
    chainId: 1,
    maxFeePerGas: parseGDrip('2'),
    maxPriorityFeePerGas: parseGDrip('2'),
  }

  test('default', () => {
    const serialized = serializeTransaction(baseEip1559)
    expect(serialized).toMatchInlineSnapshot(
      `"0x63667802eb8203118477359400847735940082520894139fd6e51aad88f6f4ce6ab8827279cfffb922668064640180c0"`,
    )
  })

  test('signed 1559', async () => {
    const signature = await sign({
      hash: keccak256(serializeTransaction(baseEip1559)),
      privateKey:
        '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
    })
    const serialized = serializeTransaction(baseEip1559, signature)

    expect(serialized).toMatchInlineSnapshot(
      `"0x63667802f86feb8203118477359400847735940082520894139fd6e51aad88f6f4ce6ab8827279cfffb922668064640180c001a0f934d62f67dbcb9ef6d821f1a6a68aafa593d255f663c85d8869bfa9563fe393a0284b6e12cef77f5e1e9e2c2840aa8ccfba67c9d0882c9064d71bc45209cfbe3f"`,
    )
  })
})

describe('2930', () => {
  const baseEip2930 = {
    ...base,
    chainId: 1,
    accessList: [
      {
        address: 'cfxtest:aak39z1fdm02v71y33znvaxwthh99skcp2s48zasbp',
        storageKeys: [
          '0x60fdd29ff912ce880cd3edaf9f932dc61d3dae823ea77e0323f94adb9f6a72fe',
        ],
      },
    ],
    gasPrice: parseGDrip('2'),
  } satisfies TransactionSerializableEIP2930

  test('default', () => {
    const serialized = serializeTransaction(baseEip2930)
    expect(serialized).toMatchInlineSnapshot(
      `"0x63667801f85f820311847735940082520894139fd6e51aad88f6f4ce6ab8827279cfffb922668064640180f838f794139fd6e51aad88f6f4ce6ab8827279cfffb92266e1a060fdd29ff912ce880cd3edaf9f932dc61d3dae823ea77e0323f94adb9f6a72fe"`,
    )
  })

  test('signed', async () => {
    const signature = await sign({
      hash: keccak256(serializeTransaction(baseEip2930)),
      privateKey:
        '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80',
    })
    const serialized = serializeTransaction(baseEip2930, signature)

    expect(serialized).toMatchInlineSnapshot(
      `"0x63667801f8a4f85f820311847735940082520894139fd6e51aad88f6f4ce6ab8827279cfffb922668064640180f838f794139fd6e51aad88f6f4ce6ab8827279cfffb92266e1a060fdd29ff912ce880cd3edaf9f932dc61d3dae823ea77e0323f94adb9f6a72fe01a0b31185b3b7bc8ad0ae24fd65fb9bbd409f181880f32dc571567b87c1691a0ecda068efc71e831f68deed8c497497030befd20cecc1582ebf54cca4bd87ec24dc74"`,
    )
  })
})
