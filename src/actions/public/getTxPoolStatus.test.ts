import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getTxPoolStatus } from './getTxPoolStatus.js'

test('calls txpool_status and formats counts to bigint', async () => {
  const request = vi.fn(async (_args: unknown) => ({
    deferred: '0x2',
    ready: '0x5',
    received: '0xa',
    unexecuted: '0x1',
  }))
  const client = createClient({ transport: custom({ request }) })

  expect(await getTxPoolStatus(client)).toEqual({
    deferred: 2n,
    ready: 5n,
    received: 10n,
    unexecuted: 1n,
  })
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'txpool_status',
  })
})
