import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSCommittee } from './getPoSCommittee.js'

const nodeAddress = `0x${'1'.repeat(64)}` as const

const rpcCommittee = {
  currentCommittee: {
    epochNumber: '0x5',
    nodes: [{ address: nodeAddress, votingPower: '0xa' }],
    quorumVotingPower: '0x7',
    totalVotingPower: '0xa',
  },
  elections: [
    {
      isFinalized: true,
      startBlockNumber: '0x10',
      topElectingNodes: [{ address: nodeAddress, votingPower: '0xa' }],
    },
  ],
}

describe('getPoSCommittee', () => {
  test('default and with blockNumber 0n', async () => {
    const request = vi.fn(async (_args: unknown) => rpcCommittee)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    const result = await getPoSCommittee(client)
    expect(request).toHaveBeenLastCalledWith({
      method: 'pos_getCommittee',
      params: [],
    })
    expect(result.currentCommittee.epochNumber).toBe(5n)
    expect(result.currentCommittee.nodes[0]?.votingPower).toBe(10n)
    expect(result.elections[0]?.startBlockNumber).toBe(16n)

    await getPoSCommittee(client, { blockNumber: 0n })
    expect(request).toHaveBeenLastCalledWith({
      method: 'pos_getCommittee',
      params: ['0x0'],
    })
  })
})
