import { describe, expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPoSTransactionByNumber } from './getPoSTransactionByNumber.js'

describe('getPoSTransactionByNumber', () => {
  test('formats PoS transaction and handles null', async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce({
        blockHash: `0x${'1'.repeat(64)}`,
        blockNumber: '0x5',
        from: `0x${'2'.repeat(64)}`,
        hash: `0x${'3'.repeat(64)}`,
        number: '0x0',
        payload: {
          blockHash: `0x${'4'.repeat(64)}`,
          height: '0xa',
        },
        status: 'Executed',
        timestamp: '0x64',
        type: 'PivotDecision',
      })
      .mockResolvedValueOnce(null)

    const client = createClient({
      transport: custom({ request: (args) => request(args) }),
    })

    const tx = await getPoSTransactionByNumber(client, {
      transactionNumber: 0n,
    })
    expect(request).toHaveBeenNthCalledWith(1, {
      method: 'pos_getTransactionByNumber',
      params: ['0x0'],
    })
    expect(tx?.number).toBe(0n)
    expect(tx?.blockNumber).toBe(5n)
    expect(tx?.timestamp).toBe(100n)

    expect(
      await getPoSTransactionByNumber(client, { transactionNumber: 99n }),
    ).toBeNull()
  })
})
