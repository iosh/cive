import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSRewards } from './getPoSRewards.js'

const posAddress = `0x${'1'.repeat(64)}` as const
const powAddress = 'cfxtest:aak2rra2njvd77ezwjvx04kkds9fzagfe6d5r8e957' as const

describe('getPoSRewards', () => {
  test('formats rewards and returns null when empty', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        accountRewards: [{ posAddress, powAddress, reward: '0x3e8' }],
        powEpochHash: `0x${'2'.repeat(64)}`,
      })

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    expect(await getPoSRewards(client, { epochNumber: 0n })).toBeNull()
    expect(request).toHaveBeenNthCalledWith(1, {
      method: 'pos_getRewardsByEpoch',
      params: ['0x0'],
    })

    const rewards = await getPoSRewards(client, { epochNumber: 10n })
    expect(request).toHaveBeenNthCalledWith(2, {
      method: 'pos_getRewardsByEpoch',
      params: ['0xa'],
    })
    expect(rewards?.accountRewards[0]?.reward).toBe(1000n)
  })
})
