import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSStatus } from './getPoSStatus.js'

describe('getPoSStatus', () => {
  test('formats PoS status fields', async () => {
    const request = vi.fn(async (_args: unknown) => ({
      epoch: '0x3',
      latestCommitted: '0x10',
      latestTxNumber: '0x20',
      latestVoted: null,
      pivotDecision: {
        blockHash: `0x${'1'.repeat(64)}`,
        height: '0x64',
      },
    }))

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })
    const status = await getPoSStatus(client)

    expect(request).toHaveBeenCalledWith({ method: 'pos_getStatus' })
    expect(status).toEqual({
      epoch: 3n,
      latestCommitted: 16n,
      latestTxNumber: 32n,
      latestVoted: null,
      pivotDecision: {
        blockHash: `0x${'1'.repeat(64)}`,
        height: 100n,
      },
    })
  })
})
