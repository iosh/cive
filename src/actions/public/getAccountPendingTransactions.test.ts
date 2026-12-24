import { afterAll, beforeAll, expect, expectTypeOf, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import type { AccountPendingTransactionStatus } from '../../types/account.js'
import type { Transaction } from '../../types/transaction.js'
import { parseCFX } from '../../utils/unit/parseCFX.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getAccountPendingTransactions } from './getAccountPendingTransactions.js'

const sourceAccount = getTestAccount(accounts[0])
const futureNonceAccount = getTestAccount(accounts[1])
const client = devConflux.getClient({ account: sourceAccount })

beforeAll(async () => {
  await devConflux.start()

  await sendTransaction(client, {
    to: sourceAccount.address,
    value: parseCFX('0.01'),
  })
  await sendTransaction(client, {
    to: sourceAccount.address,
    value: parseCFX('0.01'),
  })
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const pendingTransactions = await getAccountPendingTransactions(client, {
    address: sourceAccount.address,
  })

  expectTypeOf(
    pendingTransactions.firstTxStatus,
  ).toEqualTypeOf<AccountPendingTransactionStatus | null>()
  expectTypeOf(pendingTransactions.pendingTransactions).toEqualTypeOf<
    Transaction[]
  >()
  expect(pendingTransactions.pendingCount).toBe(2n)
  expect(pendingTransactions.firstTxStatus).toBe('ready')
  expect(pendingTransactions.pendingTransactions.length).toBe(2)
})

test('with nonce', async () => {
  const pendingTransactions = await getAccountPendingTransactions(client, {
    address: sourceAccount.address,
    nonce: 1,
  })

  expect(pendingTransactions.pendingCount).toBe(1n)
  expect(pendingTransactions.firstTxStatus).toBe('ready')
  expect(pendingTransactions.pendingTransactions.length).toBe(1)

  expect(
    await getAccountPendingTransactions(client, {
      address: sourceAccount.address,
      nonce: 2,
    }),
  ).toMatchInlineSnapshot(`
    {
      "firstTxStatus": null,
      "pendingCount": 0n,
      "pendingTransactions": [],
    }
  `)
})

test('with limit', async () => {
  const pendingTransactions = await getAccountPendingTransactions(client, {
    address: sourceAccount.address,
    limit: 1,
  })

  expect(pendingTransactions.pendingCount).toBe(2n)
  expect(pendingTransactions.firstTxStatus).toBe('ready')
  expect(pendingTransactions.pendingTransactions.length).toBe(1)

  const pendingTransactions2 = await getAccountPendingTransactions(client, {
    address: sourceAccount.address,
    limit: 999,
  })

  expect(pendingTransactions2.pendingCount).toBe(2n)
  expect(pendingTransactions2.firstTxStatus).toBe('ready')
  expect(pendingTransactions2.pendingTransactions.length).toBe(2)
})

test('behavior: futureNonce status', async () => {
  await sendTransaction(client, {
    account: futureNonceAccount,
    to: sourceAccount.address,
    value: parseCFX('0.01'),
    nonce: 10,
  })

  const pendingTransactions = await getAccountPendingTransactions(client, {
    address: futureNonceAccount.address,
  })

  expect(pendingTransactions.pendingCount).toBe(1n)
  expect(pendingTransactions.firstTxStatus).toEqual({
    pending: 'futureNonce',
  })
  expect(pendingTransactions.pendingTransactions.length).toBe(1)
})
