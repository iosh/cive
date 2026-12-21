import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { traceFilter } from './traceFilter.js'

const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const
const base32Addr = 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv' as const
const decodedBase32Hex = '0x88c27bd05a7a58bafed6797efa0cce4e1d55302f' as const
const hexAddr = '0x85d80245dc02f5a89589e1f19c5c718e405b56cd' as const

test('formats filter params including base32 to hex conversion and 0n epochs', async () => {
  const request = vi.fn(async (_args: unknown) => [
    {
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from: base32Addr,
        to: base32Addr,
        value: '0x10',
        gas: '0x5208',
        input: '0x',
        callType: 'call',
      },
      epochHash: hash,
      epochNumber: '0x0',
      blockHash: hash,
      transactionPosition: '0x0',
      transactionHash: hash,
    },
  ])
  const client = createClient({
    transport: custom({ request }),
  })

  const traces = await traceFilter(client, {
    fromEpoch: 0n,
    toEpoch: 'latest_finalized',
    fromAddress: [base32Addr, hexAddr],
    toAddress: base32Addr,
    actionTypes: ['call', 'self_destruct'],
    after: 0n,
    count: 10n,
  })

  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'trace_filter',
    params: [
      {
        fromEpoch: '0x0',
        toEpoch: 'latest_finalized',
        fromAddress: [decodedBase32Hex, hexAddr],
        toAddress: decodedBase32Hex,
        actionTypes: ['call', 'self_destruct'],
        after: '0x0',
        count: '0xa',
      },
    ],
  })
  expect(traces).toEqual([
    {
      type: 'call',
      valid: true,
      action: {
        space: 'native',
        from: base32Addr,
        to: base32Addr,
        value: 16n,
        gas: 21000n,
        input: '0x',
        callType: 'call',
      },
      epochHash: hash,
      epochNumber: 0n,
      blockHash: hash,
      transactionPosition: 0n,
      transactionHash: hash,
    },
  ])
})

test('normalizes uppercase 0X hex addresses and supports explicit undefined under exactOptionalPropertyTypes', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const client = createClient({
    transport: custom({ request }),
  })

  const uppercaseHex = `0X${hexAddr.slice(2)}` as unknown as typeof hexAddr
  const maybeCount: bigint | undefined = undefined

  expect(
    await traceFilter(client, {
      fromAddress: uppercaseHex,
      count: maybeCount,
    }),
  ).toBeNull()
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'trace_filter',
    params: [{ fromAddress: hexAddr }],
  })
})

test('returns null when node returns null', async () => {
  const client = createClient({
    transport: custom({ request: vi.fn(async (_args: unknown) => null) }),
  })

  expect(await traceFilter(client)).toBeNull()
})
