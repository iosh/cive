import { expect, expectTypeOf, onTestFinished, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { createPublicClient } from '../../clients/createPublicClient.js'
import { fallback } from '../../clients/transports/fallback.js'
import { http } from '../../clients/transports/http.js'
import { webSocket } from '../../clients/transports/webSocket.js'
import { createBlock } from '../test/createBlock.js'
import { mine } from '../test/mine.js'
import { mineWithReferees } from '../test/mineWithReferees.js'
import { setPivot } from '../test/setPivot.js'
import { getBlock } from './getBlock.js'
import { watchEpochs } from './watchEpochs.js'

test('shares the fallback socket and preserves replacement epochs and execution order', async () => {
  await devConflux.start()
  onTestFinished(() => devConflux.stop())
  const urls = await devConflux.listen()
  const client = devConflux.getClient()
  await mine(client, { blocks: 6 })
  const parent = await getBlock(client, { epochTag: 'latest_mined' })
  const publicClient = createPublicClient({
    transport: fallback([
      http(urls.http),
      webSocket(urls.ws, { keepAlive: false, reconnect: false }),
    ]),
  })
  const socket =
    await publicClient.transport.transports[1].value!.getRpcClient()
  onTestFinished(() => socket.close())
  const onEpoch = vi.fn()
  const onEpochNumber = vi.fn()
  const unwatch = watchEpochs(publicClient, { onEpoch })
  const stopNumbers = publicClient.watchEpochNumber({
    poll: false,
    epochTag: 'latest_mined',
    onEpochNumber,
  })
  onTestFinished(unwatch)
  onTestFinished(stopNumbers)
  await vi.waitFor(() => expect(socket.subscriptions.size).toBe(1))

  await mine(client)
  const first = await getBlock(client, { epochTag: 'latest_mined' })
  const epochNumber = first.epochNumber
  await vi.waitFor(() =>
    expect(onEpochNumber).toHaveBeenCalledWith(epochNumber, undefined),
  )
  stopNumbers()
  stopNumbers()
  const replacement = await createBlock(client, {
    parent: parent.hash,
    timestamp: first.timestamp + 1n,
  })
  await setPivot(client, { hash: replacement })
  const referee = await createBlock(client, {
    parent: parent.hash,
    timestamp: first.timestamp + 2n,
  })
  const pivot = await mineWithReferees(client, { referees: [referee] })

  const original = { epochNumber, epochHashesOrdered: [first.hash] }
  const replaced = { epochNumber, epochHashesOrdered: [replacement] }
  const next = {
    epochNumber: epochNumber + 1n,
    epochHashesOrdered: [referee, pivot],
  }
  await vi.waitFor(() =>
    expect(onEpoch.mock.calls).toEqual([
      [original, undefined],
      [replaced, original],
      [next, replaced],
    ]),
  )
  expect(onEpochNumber).toHaveBeenCalledTimes(1)
  unwatch()
  await vi.waitFor(() => expect(socket.subscriptions.size).toBe(0))

  const httpClient = createPublicClient({ transport: http(urls.http) })
  expectTypeOf(httpClient.watchEpochs).parameter(0).toBeNever()
  expect(() => httpClient.watchEpochs({ onEpoch } as never)).toThrow(
    'WebSocket',
  )
})
