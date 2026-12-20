import { describe, expect, test } from 'vitest'
import type { RpcLocalizedTrace, RpcTraceBlock } from '../../types/rpc.js'
import { formatLocalizedTrace, formatTrace, formatTraceBlock } from './trace.js'

const from = 'cfx:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x' as const
const to = 'cfx:aas59h7g8j0e26b4w3x7w29y5b8m7g3p2p2k5r4x6y' as const
const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const

describe('formatTrace', () => {
  test('formats call action quantities without mutating input', () => {
    const raw = {
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from,
        to,
        value: '0x3e8',
        gas: '0x5208',
        input: '0x',
        callType: 'call',
      },
    } as const

    const formatted = formatTrace(raw)
    expect(formatted).toEqual({
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from,
        to,
        value: 1000n,
        gas: 21000n,
        input: '0x',
        callType: 'call',
      },
    })
    // Original RPC payload must remain untouched
    expect(raw.action.value).toBe('0x3e8')
    expect(raw.action.gas).toBe('0x5208')
  })

  test('formats call_result, suicide, and set_auth actions', () => {
    expect(
      formatTrace({
        type: 'call_result',
        valid: true,
        action: {
          outcome: 'success',
          gasLeft: '0x10',
          returnData: '0x',
        },
      }),
    ).toEqual({
      type: 'call_result',
      valid: true,
      action: {
        outcome: 'success',
        gasLeft: 16n,
        returnData: '0x',
      },
    })

    expect(
      formatTrace({
        type: 'suicide',
        valid: true,
        action: {
          space: 'native',
          address: from,
          balance: '0x64',
          refundAddress: to,
        },
      }),
    ).toEqual({
      type: 'suicide',
      valid: true,
      action: {
        space: 'native',
        address: from,
        balance: 100n,
        refundAddress: to,
      },
    })

    expect(
      formatTrace({
        type: 'set_auth',
        valid: true,
        action: {
          space: 'evm',
          address: to,
          chainId: '0x405',
          nonce: '0x2',
          outcome: 'success',
          author: from,
        },
      }),
    ).toEqual({
      type: 'set_auth',
      valid: true,
      action: {
        space: 'evm',
        address: to,
        chainId: 1029n,
        nonce: 2n,
        outcome: 'success',
        author: from,
      },
    })
  })
})

describe('formatLocalizedTrace / formatTraceBlock', () => {
  test('formats localized trace epochNumber and transactionPosition', () => {
    const raw: RpcLocalizedTrace = {
      type: 'internal_transfer_action',
      valid: true,
      action: {
        from,
        fromPocket: 'balance',
        fromSpace: 'native',
        to,
        toPocket: 'balance',
        toSpace: 'native',
        value: '0x0',
      },
      epochHash: hash,
      epochNumber: '0x2a',
      blockHash: hash,
      transactionPosition: '0x0',
      transactionHash: hash,
    }

    expect(formatLocalizedTrace(raw)).toEqual({
      ...raw,
      action: { ...raw.action, value: 0n },
      epochNumber: 42n,
      transactionPosition: 0n,
    })
  })

  test('formats trace block', () => {
    const raw: RpcTraceBlock = {
      blockHash: hash,
      epochHash: hash,
      epochNumber: '0xa',
      transactionTraces: [
        {
          transactionHash: hash,
          transactionPosition: '0x1',
          traces: [
            {
              type: 'call_result',
              valid: true,
              action: {
                outcome: 'success',
                gasLeft: '0x0',
                returnData: '0x',
              },
            },
          ],
        },
      ],
    }

    expect(formatTraceBlock(raw)).toEqual({
      blockHash: hash,
      epochHash: hash,
      epochNumber: 10n,
      transactionTraces: [
        {
          transactionHash: hash,
          transactionPosition: 1n,
          traces: [
            {
              type: 'call_result',
              valid: true,
              action: {
                outcome: 'success',
                gasLeft: 0n,
                returnData: '0x',
              },
            },
          ],
        },
      ],
    })
  })
})
