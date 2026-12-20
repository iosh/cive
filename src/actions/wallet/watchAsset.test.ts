import { expect, test, vi } from 'vitest'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { watchAsset } from './watchAsset.js'

test('calls wallet_watchAsset with CRC20 token and base32 address', async () => {
  const request = vi.fn(async (_args: unknown) => true)
  const client = createClient({
    transport: custom({ request }),
  })

  const params = {
    type: 'CRC20' as const,
    options: {
      address: 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv' as const,
      symbol: 'USDT',
      decimals: 18,
    },
  }

  expect(await watchAsset(client, params)).toBe(true)
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'wallet_watchAsset',
    params,
  })
})
