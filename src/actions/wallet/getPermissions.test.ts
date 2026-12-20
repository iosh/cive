import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { getPermissions } from './getPermissions.js'

test('calls wallet_getPermissions', async () => {
  const mockPermissions = [
    {
      caveats: [],
      date: 1700000000,
      id: 'perm-1',
      invoker: 'https://confluxnetwork.org',
      parentCapability: 'cfx_accounts',
    },
  ]
  const request = vi.fn(async (_args: unknown) => mockPermissions)
  const client = createClient({
    transport: custom({ request }),
  })

  expect(await getPermissions(client)).toEqual(mockPermissions)
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'wallet_getPermissions',
  })
})
