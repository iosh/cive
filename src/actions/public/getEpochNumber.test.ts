import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { mine } from '../test/mine.js'
import { getEpochNumber } from './getEpochNumber.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await getEpochNumber(client, { cacheTime: 0 })).toMatchInlineSnapshot(
    '0n',
  )
})

test('with args epoch tag', async () => {
  await mine(client, { blocks: 10 })
  expect(
    await getEpochNumber(client, { epochTag: 'earliest' }),
  ).toMatchInlineSnapshot('0n')

  expect(
    await getEpochNumber(client, { epochTag: 'latest_checkpoint' }),
  ).toMatchInlineSnapshot('0n')

  expect(
    await getEpochNumber(client, { epochTag: 'latest_finalized' }),
  ).toMatchInlineSnapshot('0n')

  expect(
    await getEpochNumber(client, { epochTag: 'latest_state' }),
  ).toMatchInlineSnapshot('6n')

  expect(
    await getEpochNumber(client, { epochTag: 'latest_mined', cacheTime: 0 }),
  ).toMatchInlineSnapshot('10n')
})

test('with cache time', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    await mine(client, { blocks: 1 })
    const epochNumber = await getEpochNumber(client, {
      cacheTime: 1_000,
      epochTag: 'latest_mined',
    })
    expect(epochNumber).toMatchInlineSnapshot('10n')
    await mine(client, { blocks: 1 })
    await mine(client, { blocks: 1 })

    expect(await getEpochNumber(client, { cacheTime: 1_000 })).toBe(epochNumber)
    vi.advanceTimersByTime(1_000)

    const epochNumberAfterExpiry = await getEpochNumber(client, {
      cacheTime: 1_000,
      epochTag: 'latest_mined',
    })
    expect(epochNumberAfterExpiry).toMatchInlineSnapshot('13n')

    await mine(client, { blocks: 1 })

    expect(
      await getEpochNumber(client, { epochTag: 'latest_mined', cacheTime: 0 }),
    ).toMatchInlineSnapshot('14n')
    await mine(client, { blocks: 1 })
    expect(
      await getEpochNumber(client, { epochTag: 'latest_mined', cacheTime: 0 }),
    ).toMatchInlineSnapshot('15n')
    await mine(client, { blocks: 1 })
    expect(
      await getEpochNumber(client, { epochTag: 'latest_mined', cacheTime: 0 }),
    ).toMatchInlineSnapshot('16n')
  } finally {
    vi.useRealTimers()
  }
})
