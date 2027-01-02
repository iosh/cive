import { TipAboveFeeCapError, padHex } from 'viem'
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { privateKeyToAccount } from '../../accounts/privateKeyToAccount.js'
import { toAccount } from '../../accounts/toAccount.js'
import type {
  TransactionRequestBase,
  TransactionRequestEIP1559,
  TransactionRequestEIP2930,
  TransactionRequestLegacy,
  TransactionSerializable,
} from '../../types/transaction.js'
import { parseGDrip } from '../../utils/index.js'
import { parseTransaction } from '../../utils/transaction/parseTransaction.js'
import { signTransaction } from './signTransaction.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

const sourceAccount = accounts[0]
const base = {
  from: accounts[0].base32Address,
  gas: 21000n,
  nonce: 785,
  epochHeight: 1n,
  storageLimit: 1000n,
} satisfies TransactionRequestBase

test.each([
  { kind: 'local', account: getTestAccount(sourceAccount) },
  { kind: 'JSON-RPC', account: sourceAccount.base32Address },
])(
  'captures the $kind request before fetching the chain ID',
  async ({ account }) => {
    const to = accounts[1].base32Address
    const storageKeys = [padHex('0x01')]
    class Transfer {
      account = account
      gasPrice = parseGDrip('2')
      accessList = [{ address: to, storageKeys }]
      get to() {
        return to
      }
    }

    const signing = signTransaction(client, new Transfer())
    storageKeys.push(padHex('0x02'))

    const tx = parseTransaction({
      serializedTransaction: await signing,
      networkId: sourceAccount.netId,
    })
    expect(tx.to).toBe(to)
    expect(tx.accessList?.[0].storageKeys).toEqual([padHex('0x01')])
  },
)

test('passes the original extension values to a custom signer', async () => {
  const signer = getTestAccount(sourceAccount)
  const sign = vi.fn((tx: TransactionSerializable) =>
    signer.signTransaction(tx),
  )
  let payload = '0x1234'
  const signing = signTransaction(client, {
    account: toAccount({ ...signer, signTransaction: sign }),
    gasPrice: parseGDrip('2'),
    get payload() {
      return payload
    },
    accessList: [{ address: signer.address, storageKeys: [], label: 'sender' }],
  })
  payload = '0x5678'
  await signing
  expect(sign.mock.calls[0][0]).toMatchObject({
    payload: '0x1234',
    accessList: [{ label: 'sender' }],
  })
})

describe('1559', () => {
  const baseEip1559 = {
    ...base,
    type: 'eip1559',
  } as const satisfies TransactionRequestEIP1559

  test('rejects a priority fee above a zero cap for a JSON-RPC account', async () => {
    await expect(
      signTransaction(client, {
        account: sourceAccount.base32Address,
        ...baseEip1559,
        maxFeePerGas: 0n,
        maxPriorityFeePerGas: 1n,
      }),
    ).rejects.toThrow(TipAboveFeeCapError)
  })

  test('default: local', async () => {
    const signature = await signTransaction(client, {
      account: privateKeyToAccount(sourceAccount.privateKey, {
        networkId: sourceAccount.netId,
      }),
      ...baseEip1559,
    })
    expect(signature).toMatchInlineSnapshot(
      `"0x63667802f858d4820311808082520880808203e8018303114580c080a014f13ad9cebfc1f5427e575ca2a8f45c8908799142baf29c77020f45d42b230da05e5e7565519f4c1d39e46a9ea224b5b4fb1b47f663e24037b9f2f0d67dd82953"`,
    )
  })
})

describe('eip2930', () => {
  const baseEip2930 = {
    ...base,
    type: 'eip2930',
  } as const satisfies TransactionRequestEIP2930

  test('default: local', async () => {
    const signature = await signTransaction(client, {
      account: privateKeyToAccount(sourceAccount.privateKey, {
        networkId: sourceAccount.netId,
      }),
      ...baseEip2930,
    })
    expect(signature).toMatchInlineSnapshot(
      `"0x63667801f857d38203118082520880808203e8018303114580c001a043b3d25f239de18719d54a237097609ef3e641cc9505fccfd30b46bf8851e6efa0249eee8e8cb30fadde57a19e2a07f89d53c18e260c68a371fa977de387aa2e3f"`,
    )
  })
})

describe('legacy', () => {
  const baseLegacy = {
    ...base,
    gasPrice: parseGDrip('2'),
    type: 'legacy',
  } as const satisfies TransactionRequestLegacy

  test('default', async () => {
    expect(
      await signTransaction(client, {
        account: privateKeyToAccount(sourceAccount.privateKey, {
          networkId: sourceAccount.netId,
        }),
        ...baseLegacy,
      }),
    ).toMatchInlineSnapshot(
      `"0xf85ad6820311847735940082520880808203e801830311458001a0d0f203a0885ae811973e3447399bfc7babf3bc40d0b37a3688b33ecd2d809c7fa0197b340f27c0614a23d13ba9120c75cd36fc4e713c91da05c35b365182ca9a23"`,
    )
  })
})
