import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { traceTransaction } from './traceTransaction.js'

const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const
const from = 'cfx:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x' as const
const to = 'cfx:aas59h7g8j0e26b4w3x7w29y5b8m7g3p2p2k5r4x6y' as const

test('returns formatted array of localized traces', async () => {
  const request = vi.fn(async (_args: unknown) => [
    {
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from,
        to,
        value: '0x10',
        gas: '0x5208',
        input: '0x',
        callType: 'call',
      },
      epochHash: hash,
      epochNumber: '0x5',
      blockHash: hash,
      transactionPosition: '0x0',
      transactionHash: hash,
    },
  ])
  const client = createClient({
    transport: custom({ request }),
  })

  const traces = await traceTransaction(client, { transactionHash: hash })
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'trace_transaction',
    params: [hash],
  })
  expect(traces).toEqual([
    {
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from,
        to,
        value: 16n,
        gas: 21000n,
        input: '0x',
        callType: 'call',
      },
      epochHash: hash,
      epochNumber: 5n,
      blockHash: hash,
      transactionPosition: 0n,
      transactionHash: hash,
    },
  ])
})

test('returns null when node returns null', async () => {
  const client = createClient({
    transport: custom({ request: vi.fn(async () => null) }),
  })

  expect(await traceTransaction(client, { transactionHash: hash })).toBeNull()
})
