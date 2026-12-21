import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSAccountByPowAddress } from './getPoSAccountByPowAddress.js'

const powAddress = 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv' as const
const mockRpcAccount = {
  address: '0x0000000000000000000000000000000000000000000000000000000000000001',
  blockNumber: '0xa',
  status: {
    availableVotes: '0x1',
    forfeited: '0x0',
    forceRetired: null,
    inQueue: [{ endBlockNumber: '0x2', power: '0x3' }],
    locked: '0x4',
    outQueue: [],
    unlocked: '0x5',
  },
}

test('calls pos_getAccountByPowAddress without blockNumber', async () => {
  const request = vi.fn(async (_args: unknown) => mockRpcAccount)
  const client = createClient({ transport: custom({ request }) })

  const account = await getPoSAccountByPowAddress(client, {
    address: powAddress,
  })
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'pos_getAccountByPowAddress',
    params: [powAddress],
  })
  expect(account.blockNumber).toBe(10n)
  expect(account.status.availableVotes).toBe(1n)
  expect(account.status.forceRetired).toBeNull()
  expect(account.status.inQueue).toEqual([{ endBlockNumber: 2n, power: 3n }])
})

test('preserves blockNumber: 0n', async () => {
  const request = vi.fn(async (_args: unknown) => mockRpcAccount)
  const client = createClient({ transport: custom({ request }) })

  await getPoSAccountByPowAddress(client, {
    address: powAddress,
    blockNumber: 0n,
  })
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'pos_getAccountByPowAddress',
    params: [powAddress, '0x0'],
  })
})
