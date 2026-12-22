import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { BlockNotFoundError } from '../../errors/block.js'
import { getPoSBlock } from './getPoSBlock.js'

const blockHash = `0x${'1'.repeat(64)}` as const
const minerHash = `0x${'2'.repeat(64)}` as const

const rpcPoSBlock = {
  epoch: '0x2',
  hash: blockHash,
  height: '0x10',
  lastTxNumber: '0x5',
  miner: minerHash,
  parentHash: `0x${'3'.repeat(64)}`,
  pivotDecision: {
    blockHash: `0x${'4'.repeat(64)}`,
    height: '0x20',
  },
  round: '0x3',
  signatures: [],
  timestamp: '0x64',
}

describe('getPoSBlock', () => {
  test('by blockTag, blockNumber, and blockHash', async () => {
    const request = vi.fn(async (_args: unknown) => rpcPoSBlock)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    const byTag = await getPoSBlock(client, { blockTag: 'latest_committed' })
    expect(request).toHaveBeenLastCalledWith({
      method: 'pos_getBlockByNumber',
      params: ['latest_committed'],
    })
    expect(byTag.height).toBe(16n)
    expect(byTag.pivotDecision?.height).toBe(32n)

    await getPoSBlock(client, { blockNumber: 0n })
    expect(request).toHaveBeenLastCalledWith({
      method: 'pos_getBlockByNumber',
      params: ['0x0'],
    })

    await getPoSBlock(client, { blockHash })
    expect(request).toHaveBeenLastCalledWith({
      method: 'pos_getBlockByHash',
      params: [blockHash],
    })
  })

  test('throws BlockNotFoundError when RPC returns null', async () => {
    const request = vi.fn(async (_args: unknown) => null)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    await expect(getPoSBlock(client, { blockHash })).rejects.toThrowError(
      BlockNotFoundError,
    )
  })
})
