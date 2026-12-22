import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { mine } from '../test/mine.js'
import { getCollateralInfo } from './getCollateralInfo.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await getCollateralInfo(client)).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
  await mine(client, { blocks: 10 })
  expect(await getCollateralInfo(client)).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
})
test('with args epoch tag', async () => {
  await mine(client, { blocks: 10 })
  expect(
    await getCollateralInfo(client, { epochTag: 'earliest' }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)

  expect(
    await getCollateralInfo(client, { epochTag: 'latest_checkpoint' }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
  expect(
    await getCollateralInfo(client, { epochTag: 'latest_state' }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
})

test('with args epoch number', async () => {
  await mine(client, { blocks: 10 })
  expect(
    await getCollateralInfo(client, { epochNumber: 10n }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)

  expect(
    await getCollateralInfo(client, { epochNumber: 11n }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
  expect(
    await getCollateralInfo(client, { epochNumber: 12n }),
  ).toMatchInlineSnapshot(`
    {
      "convertedStoragePoints": 20480n,
      "totalStorageTokens": 50062500000000000000n,
      "usedStoragePoints": 0n,
    }
  `)
})
