import { expect, test, vi } from 'vitest'
import { mainnet } from '../../chains/definitions/mainnet.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { addChain } from './addChain.js'

test('calls wallet_addConfluxChain with formatted chain params', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const client = createClient({
    transport: custom({ request }),
  })

  await addChain(client, { chain: mainnet })

  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'wallet_addConfluxChain',
    params: [
      {
        chainId: '0x405',
        chainName: mainnet.name,
        nativeCurrency: mainnet.nativeCurrency,
        rpcUrls: mainnet.rpcUrls.default.http,
        blockExplorerUrls: [mainnet.blockExplorers.default.url],
      },
    ],
  })
})
