import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'

import { mine } from '../test/mine.js'
import { getBestBlockHash } from './getBestBlockHash.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await getBestBlockHash(client)).toBeDefined()
  await mine(client, { blocks: 1 })
  expect(await getBestBlockHash(client)).toBeDefined()
  await mine(client, { blocks: 1 })
})
