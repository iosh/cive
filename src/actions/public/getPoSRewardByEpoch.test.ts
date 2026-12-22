import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSRewardByEpoch } from './getPoSRewardByEpoch.js'

const posAddress = `0x${'1'.repeat(64)}` as const
const powAddress = 'cfxtest:aak2rra2njvd77ezwjvx04kkds9fzagfe6d5r8e957' as const

describe('getPoSRewardByEpoch', () => {
  test('formats rewards and handles null', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        accountRewards: [{ posAddress, powAddress, reward: '0x64' }],
        powEpochHash: `0x${'2'.repeat(64)}`,
      })
      .mockResolvedValueOnce(null)

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    const rewards = await getPoSRewardByEpoch(client, { epochNumber: 0n })
    expect(request).toHaveBeenNthCalledWith(1, {
      method: 'cfx_getPoSRewardByEpoch',
      params: ['0x0'],
    })
    expect(rewards?.accountRewards[0]).toEqual({
      posAddress,
      powAddress,
      reward: 100n,
    })

    const missing = await getPoSRewardByEpoch(client, {
      epochTag: 'latest_finalized',
    })
    expect(request).toHaveBeenNthCalledWith(2, {
      method: 'cfx_getPoSRewardByEpoch',
      params: ['latest_finalized'],
    })
    expect(missing).toBeUndefined()
  })
})
