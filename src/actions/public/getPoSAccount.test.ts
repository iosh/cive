import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSAccount } from './getPoSAccount.js'

const posAddress =
  '0x046ca462890f25ed9394ca9f92c979ff48e1738a81822ecab96d83813c1a433c' as const

const rpcAccount = {
  address: posAddress,
  blockNumber: '0x1',
  status: {
    availableVotes: '0x0',
    forceRetired: null,
    forfeited: '0x0',
    inQueue: [],
    locked: '0x0',
    outQueue: [],
    unlocked: '0x0',
  },
}

describe('getPoSAccount', () => {
  test('default', async () => {
    const request = vi.fn(async (_args: unknown) => rpcAccount)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    expect(await getPoSAccount(client, { address: posAddress })).toEqual({
      address: posAddress,
      blockNumber: 1n,
      status: {
        availableVotes: 0n,
        forceRetired: null,
        forfeited: 0n,
        inQueue: [],
        locked: 0n,
        outQueue: [],
        unlocked: 0n,
      },
    })
    expect(request).toHaveBeenCalledWith({
      method: 'pos_getAccount',
      params: [posAddress],
    })
  })

  test('with blockNumber including 0n', async () => {
    const request = vi.fn(async (_args: unknown) => rpcAccount)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    await getPoSAccount(client, { address: posAddress, blockNumber: 0n })
    expect(request).toHaveBeenCalledWith({
      method: 'pos_getAccount',
      params: [posAddress, '0x0'],
    })
  })
})
