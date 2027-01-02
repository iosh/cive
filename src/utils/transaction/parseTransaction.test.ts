import {
  BaseError,
  IntegerOutOfRangeError,
  InvalidSValueError,
  RlpNonCanonicalError,
  RlpTrailingBytesError,
  concatHex,
  maxUint64,
  numberToHex,
  padHex,
  toRlp,
} from 'viem'
import { expect, expectTypeOf, onTestFinished, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts } from '~test/src/constants.js'
import { InvalidNetworkIdError } from '../../errors/address.js'
import type { Hex } from '../../types/misc.js'
import type { TransactionRequest } from '../../types/transaction.js'
import { formatTransactionRequest } from '../formatters/transactionRequest.js'
import { recoverTransactionAddress } from '../signature/recoverTransactionAddress.js'
import { parseTransaction } from './parseTransaction.js'
import { serializeTransaction } from './serializeTransaction.js'

test('matches the node signer across all three formats with distinct chain and network IDs', async () => {
  const chainId = 31337
  const networkId = accounts[0].netId
  await devConflux.start({ chainId, networkId })
  onTestFinished(() => devConflux.stop())
  const client = devConflux.getClient()
  const to = accounts[1].base32Address
  const base = { from: accounts[0].base32Address, to, value: 1n }
  const gasPrice = 3_000_000_000n
  const requests: TransactionRequest[] = [
    { ...base, type: 'legacy', gasPrice },
    {
      ...base,
      type: 'eip2930',
      gasPrice,
      accessList: [{ address: to, storageKeys: [padHex('0x03')] }],
    },
    {
      ...base,
      type: 'eip1559',
      maxPriorityFeePerGas: 1_000_000_000n,
      maxFeePerGas: gasPrice,
      accessList: [],
    },
  ]
  for (const request of requests) {
    const serializedTransaction = await client.request({
      method: 'cfx_signTransaction',
      params: [formatTransactionRequest(request)],
    })
    const parameters = { serializedTransaction, networkId }
    const parsed = parseTransaction(parameters)
    const { from, ...fields } = request
    expect(parsed).toMatchObject({ ...fields, chainId })
    expect(parsed).not.toHaveProperty('from')
    expect(serializeTransaction(parsed)).toBe(serializedTransaction)
    expect(await recoverTransactionAddress(parameters)).toBe(from)

    if (request.type === 'legacy') continue
    const wrapped = {
      serializedTransaction: toRlp(serializedTransaction),
      networkId,
    }
    expect(parseTransaction(wrapped)).toEqual(parsed)
    expect(await recoverTransactionAddress(wrapped)).toBe(from)
    expect(() => parse(toRlp(wrapped.serializedTransaction))).toThrow(
      'Unsupported',
    )
  }
})

test('preserves zeroes, deployment data and the full epoch height on unsigned transactions', async () => {
  const transaction = {
    type: 'legacy',
    chainId: 1,
    nonce: 0,
    to: null,
    gasPrice: 0n,
    gas: 0n,
    value: 0n,
    storageLimit: 0n,
    epochHeight: maxUint64,
    data: '0x0001',
  } as const
  const serializedTransaction = serializeTransaction(transaction)
  const parameters = { serializedTransaction, networkId: 1 } as const
  const parsed = parseTransaction(parameters)
  expectTypeOf(parsed.type).toEqualTypeOf<'legacy'>()
  expectTypeOf(parsed.to).toEqualTypeOf<`cfxtest:${string}` | null>()
  expect(parsed).toStrictEqual(transaction)
  await expect(recoverTransactionAddress(parameters)).rejects.toThrow(
    'unsigned',
  )
  expect(() => parseTransaction({ ...parameters, networkId: 0 })).toThrow(
    InvalidNetworkIdError,
  )
})

test('keeps v = 0 and restores short signature integers to 32 bytes', () => {
  const serializedTransaction = '0x63667802cfcb80808080808080800180c0800102'
  const parsed = parseTransaction({ serializedTransaction, networkId: 1029 })
  expectTypeOf(parsed.type).toEqualTypeOf<'eip1559'>()
  expectTypeOf<
    (typeof parsed.accessList)[number]['address']
  >().toEqualTypeOf<`cfx:${string}`>()
  expect(parsed).toMatchObject({
    v: 0n,
    r: padHex('0x01'),
    s: padHex('0x02'),
    accessList: [],
  })
  expect(serializeTransaction(parsed)).toBe(serializedTransaction)
})

// A legacy body in wire order. Replace one named field at a time to test
// encodings the serializer would never produce.
const fields = {
  nonce: '0x',
  gasPrice: '0x01',
  gas: '0x',
  to: '0x',
  value: '0x',
  storageLimit: '0x',
  epochHeight: '0x',
  chainId: '0x01',
  data: '0x',
} as const
const body = Object.values(fields)

function parse(serializedTransaction: Hex) {
  return parseTransaction({ serializedTransaction, networkId: 1 })
}

test('rejects unknown types, invalid wrappers and incomplete RLP', () => {
  const signedLegacy = toRlp([body, '0x01', '0x01', '0x02'])
  const unsignedTyped = concatHex(['0x63667801', toRlp([...body, []])])
  expect(() => parse('0x02c0')).toThrow('Unsupported')
  expect(() => parse('0x63667803c0')).toThrow('Unsupported')
  for (const raw of [signedLegacy, unsignedTyped])
    expect(() => parse(toRlp(raw))).toThrow('Only signed typed')
  expect(() => parse('0xc0')).toThrow('Expected 9 fields')
  expect(() => parse('0xf8')).toThrow(BaseError)
  expect(() => parse(concatHex([signedLegacy, '0x00']))).toThrow(
    RlpTrailingBytesError,
  )
})

test('checks RLP field kinds, integer widths and minimal encoding', () => {
  for (const [field, value, error] of [
    ['nonce', '0x00', RlpNonCanonicalError],
    ['nonce', numberToHex(1n << 53n), IntegerOutOfRangeError],
    ['to', '0x01', 'address'],
    ['storageLimit', numberToHex(maxUint64 + 1n), 'storageLimit'],
    ['chainId', '0x0100000000', 'chainId'],
    ['data', [], 'data'],
  ] as const) {
    const malformed = Object.values({ ...fields, [field]: value })
    expect(() => parse(toRlp(malformed)), field).toThrow(error)
  }

  const accessList = [[accounts[1].hexAddress, ['0x01']]] as const
  const typed = concatHex(['0x63667801', toRlp([...body, accessList])])
  expect(() => parse(typed)).toThrow('storage key')
})

test('rejects invalid recovery bits, zero scalars and high s values', () => {
  expect(() => parse(toRlp([body, '0x1b', '0x01', '0x02']))).toThrow('0 or 1')
  expect(() => parse(toRlp([body, '0x', '0x', '0x']))).toThrow()
  const highS = numberToHex(1n << 255n)
  expect(() => parse(toRlp([body, '0x', '0x01', highS]))).toThrow(
    InvalidSValueError,
  )
})
