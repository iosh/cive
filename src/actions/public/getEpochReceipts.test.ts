import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { mine } from '../test/mine.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getEpochReceipts } from './getEpochReceipts.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await getEpochReceipts(client)).toEqual([[]])
  expect(await getEpochReceipts(client, { epochNumber: 0n })).toEqual([[]])

  const sourceAccount = getTestAccount(accounts[0])
  await sendTransaction(client, {
    value: 0n,
    account: sourceAccount,
  })
  await mine(client, { blocks: 5 })
  expect(
    await getEpochReceipts(client, { epochTag: 'latest_mined' }),
  ).toBeNull()
  const resultWithoutReceipts = await getEpochReceipts(client, {
    epochNumber: 1n,
  })

  expect(resultWithoutReceipts?.length).toBe(1)
  expect(resultWithoutReceipts?.[0][0].epochNumber).toBe(1n)
  expect(resultWithoutReceipts?.[0][0].space).toBe(undefined)
  const resultWithReceipts = await getEpochReceipts(client, {
    epochNumber: 1n,
    includeEthReceipts: true,
  })

  expect(resultWithReceipts?.length).toBe(1)
  expect(resultWithReceipts?.[0][0].space).toBe('native')
})

test('returns null when RPC returns null', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const mockClient = createClient({
    transport: custom({ request: (args) => request(args) }),
  })

  expect(await getEpochReceipts(mockClient, { epochNumber: 0n })).toBeNull()
  expect(request).toHaveBeenCalledWith({
    method: 'cfx_getEpochReceipts',
    params: ['0x0', false],
  })
})
