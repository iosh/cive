import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'

import { mine } from '../test/mine.js'

import { estimateMaxPriorityFeePerGas } from './estimateMaxPriorityFeePerGas.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
  await mine(client, { blocks: 10 })
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await estimateMaxPriorityFeePerGas(client)).toBeDefined()
})
