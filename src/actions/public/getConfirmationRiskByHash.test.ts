import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { mine } from '../test/mine.js'
import { getBestBlockHash } from './getBestBlockHash.js'
import { getConfirmationRiskByHash } from './getConfirmationRiskByHash.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

const randomHash = `0x${'a'.repeat(64)}` as const

test('default', async () => {
  await mine(client, { blocks: 1 })
  const hash = await getBestBlockHash(client)
  expect(
    await getConfirmationRiskByHash(client, { blockHash: hash }),
  ).toBeTypeOf('bigint')

  expect(
    await getConfirmationRiskByHash(client, { blockHash: randomHash }),
  ).toBe(undefined)
})
