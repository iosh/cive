import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { traceEpoch } from './traceEpoch.js'

const epochHash = `0x${'2'.repeat(64)}` as const
const blockHash = `0x${'1'.repeat(64)}` as const
const txHash = `0x${'3'.repeat(64)}` as const

describe('traceEpoch', () => {
  test('formats EpochTrace and handles epochNumber 0n', async () => {
    const request = vi.fn(async (_args: unknown) => ({
      cfxTraces: [
        {
          type: 'call',
          valid: true,
          epochHash,
          epochNumber: '0x0',
          blockHash,
          transactionPosition: '0x0',
          transactionHash: txHash,
          action: {
            space: 'native',
            from: 'cfxtest:aak2rra2njvd77ezwjvx04kkds9fzagfe6d5r8e957',
            to: 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv',
            value: '0x10',
            gas: '0x5208',
            input: '0x',
            callType: 'call',
          },
        },
      ],
      ethTraces: [],
      mirrorAddressMap: {},
    }))

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })
    const result = await traceEpoch(client, { epochNumber: 0n })

    expect(request).toHaveBeenCalledWith({
      method: 'trace_epoch',
      params: ['0x0'],
    })
    expect(result?.cfxTraces[0]?.epochNumber).toBe(0n)
    expect(result?.cfxTraces[0]?.transactionPosition).toBe(0n)
    expect(result?.cfxTraces[0]?.action).toMatchObject({
      value: 16n,
      gas: 21000n,
    })
  })

  test('defaults to latest_state and returns null when empty', async () => {
    const request = vi.fn(async (_args: unknown) => null)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    const result = await traceEpoch(client)
    expect(request).toHaveBeenCalledWith({
      method: 'trace_epoch',
      params: ['latest_state'],
    })
    expect(result).toBeNull()
  })
})
