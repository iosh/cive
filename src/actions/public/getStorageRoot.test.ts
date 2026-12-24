import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '../../../test/src/constants.js'
import { deployTest20 } from '../../../test/src/utils.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { mine } from '../test/mine.js'
import { getBlock } from './getBlock.js'
import { GetStorageRoot } from './getStorageRoot.js'

const client = devConflux.getClient({
  account: getTestAccount(accounts[0]),
})
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const { contractCreated } = await deployTest20(client)

  const contractRoot = await GetStorageRoot(client, {
    address: contractCreated!,
  })
  expect(contractRoot).not.toBeNull()
  expect(Object.keys(contractRoot!).sort()).toEqual([
    'delta',
    'intermediate',
    'snapshot',
  ])
  expect(contractRoot?.delta).toMatch(/^0x/)

  const eoaRoot = await GetStorageRoot(client, {
    address: accounts[0].base32Address,
  })
  expect(eoaRoot).not.toBeNull()
  expect(Object.keys(eoaRoot!).sort()).toEqual([
    'delta',
    'intermediate',
    'snapshot',
  ])
})

test('epoch tag', async () => {
  const { contractCreated } = await deployTest20(client)
  await mine(client, { blocks: 100 })
  expect(
    await GetStorageRoot(client, {
      address: contractCreated!,
      epochTag: 'earliest',
    }),
  ).toBeDefined()
  expect(
    await GetStorageRoot(client, {
      address: contractCreated!,
      epochTag: 'latest_checkpoint',
    }),
  ).toBeDefined()
  expect(
    await GetStorageRoot(client, {
      address: contractCreated!,
      epochTag: 'latest_confirmed',
    }),
  ).toBeDefined()
  expect(
    await GetStorageRoot(client, {
      address: contractCreated!,
      epochTag: 'latest_state',
    }),
  ).toBeDefined()
})

test('epoch number', async () => {
  const { contractCreated } = await deployTest20(client)
  const block = await getBlock(client)
  expect(
    await GetStorageRoot(client, {
      address: contractCreated!,
      epochNumber: block.epochNumber,
    }),
  ).toBeDefined()
})

test('behavior: returns null', async () => {
  const request = vi.fn(async () => null)
  const mockClient = createClient({
    transport: custom({ request }),
  })

  expect(
    await GetStorageRoot(mockClient, {
      address: accounts[0].base32Address,
    }),
  ).toBeNull()
})
