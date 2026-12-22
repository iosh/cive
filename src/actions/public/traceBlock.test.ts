import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { BlockNotFoundError } from '../../errors/block.js'
import { traceBlock } from './traceBlock.js'

const blockHash = `0x${'1'.repeat(64)}` as const
const epochHash = `0x${'2'.repeat(64)}` as const
const txHash = `0x${'3'.repeat(64)}` as const

describe('traceBlock', () => {
  test('formats LocalizedBlockTrace response', async () => {
    const request = vi.fn(async (_args: unknown) => ({
      blockHash,
      epochHash,
      epochNumber: '0x5',
      transactionTraces: [
        {
          transactionHash: txHash,
          transactionPosition: '0x0',
          traces: [
            {
              type: 'call',
              valid: true,
              action: {
                space: 'native',
                from: 'cfxtest:aak2rra2njvd77ezwjvx04kkds9fzagfe6d5r8e957',
                to: 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv',
                value: '0x64',
                gas: '0x5208',
                input: '0x',
                callType: 'call',
              },
            },
          ],
        },
      ],
    }))

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })
    const result = await traceBlock(client, { blockHash })

    expect(request).toHaveBeenCalledWith({
      method: 'trace_block',
      params: [blockHash],
    })
    expect(result.epochNumber).toBe(5n)
    expect(result.transactionTraces[0]?.transactionPosition).toBe(0n)
    expect(result.transactionTraces[0]?.traces[0]?.action).toMatchObject({
      value: 100n,
      gas: 21000n,
    })
  })

  test('throws BlockNotFoundError when RPC returns null', async () => {
    const request = vi.fn(async (_args: unknown) => null)
    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    await expect(traceBlock(client, { blockHash })).rejects.toThrowError(
      BlockNotFoundError,
    )
  })
})
