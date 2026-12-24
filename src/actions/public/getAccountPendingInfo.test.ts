import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getAccountPendingInfo } from './getAccountPendingInfo.js'

const sourceAccount = getTestAccount(accounts[0])
const targetAccount = getTestAccount(accounts[1])
const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(
    await getAccountPendingInfo(client, { address: sourceAccount.address }),
  ).toMatchInlineSnapshot(`
    {
      "localNonce": 0n,
      "nextPendingTx": "0x0000000000000000000000000000000000000000000000000000000000000000",
      "pendingCount": 0n,
      "pendingNonce": 0n,
    }
  `)

  expect(
    await getAccountPendingInfo(client, { address: targetAccount.address }),
  ).toMatchInlineSnapshot(`
    {
      "localNonce": 0n,
      "nextPendingTx": "0x0000000000000000000000000000000000000000000000000000000000000000",
      "pendingCount": 0n,
      "pendingNonce": 0n,
    }
  `)
})

test('with tx', async () => {
  const hash = await sendTransaction(client, {
    account: sourceAccount,
    value: 0n,
    to: targetAccount.address,
  })

  expect(
    await getAccountPendingInfo(client, { address: accounts[0].base32Address }),
  ).toEqual({
    localNonce: 0n,
    nextPendingTx: hash,
    pendingCount: 1n,
    pendingNonce: 0n,
  })
  await sendTransaction(client, {
    value: 0n,
    account: sourceAccount,
    to: targetAccount.address,
  })

  expect(
    await getAccountPendingInfo(client, { address: accounts[0].base32Address }),
  ).toEqual({
    localNonce: 0n,
    nextPendingTx: hash,
    pendingCount: 2n,
    pendingNonce: 0n,
  })

  await sendTransaction(client, {
    value: 0n,
    account: sourceAccount,
    to: targetAccount.address,
  })

  expect(
    await getAccountPendingInfo(client, { address: accounts[0].base32Address }),
  ).toEqual({
    localNonce: 0n,
    nextPendingTx: hash,
    pendingCount: 3n,
    pendingNonce: 0n,
  })
})

test('behavior: returns null', async () => {
  const request = vi.fn(async () => null)
  const mockClient = createClient({
    transport: custom({ request }),
  })

  expect(
    await getAccountPendingInfo(mockClient, {
      address: sourceAccount.address,
    }),
  ).toBeNull()
})
