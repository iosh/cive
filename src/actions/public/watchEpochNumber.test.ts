import {
  afterAll,
  beforeAll,
  describe,
  expect,
  onTestFinished,
  test,
  vi,
} from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'

import { createClient } from '../../clients/createClient.js'
import { webSocket } from '../../clients/transports/webSocket.js'
import { wait } from '../../utils/wait.js'
import { mine } from '../test/mine.js'
import {
  type OnEpochNumberParameter,
  watchEpochNumber,
} from './watchEpochNumber.js'

const client = devConflux.getClient()

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

describe('poll', () => {
  test('default', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    for (let i = 1; i <= 5; i++) {
      await mine(client, { blocks: 1 })
      await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(i + 1)
    }
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        0n,
        1n,
        2n,
        3n,
        4n,
        5n,
      ]
    `)
  })

  test('epoch tag', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
      epochTag: 'earliest',
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(2)
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        0n,
        0n,
      ]
    `)
  })

  test('emitMissed', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      emitMissed: true,
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      pollingInterval: 10,
      poll: true,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client, { blocks: 3 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(4)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(5)
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        6n,
        7n,
        8n,
        9n,
        10n,
      ]
    `)
  })

  test('emitOnBegin', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      emitOnBegin: true,
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      pollingInterval: 10,
      poll: true,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    for (let i = 1; i <= 4; i++) {
      await mine(client, { blocks: 1 })
      await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(i + 1)
    }
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        10n,
        11n,
        12n,
        13n,
        14n,
      ]
    `)
  })

  test('pollingInterval', async () => {
    const client_2 = devConflux.getClient({
      pollingInterval: 20,
    })

    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client_2, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client_2, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(2)
    await mine(client_2, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    unwatch()

    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        14n,
        15n,
        16n,
      ]
    `)
  })

  test('http transport', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    for (let i = 1; i <= 3; i++) {
      await mine(client, { blocks: 1 })
      await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(i + 1)
    }
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        16n,
        17n,
        18n,
        19n,
      ]
    `)
  })

  test('does not emit when no new incoming epoch', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []
    const unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    onTestFinished(unwatch)

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(2)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    await wait(40)
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        19n,
        20n,
        21n,
      ]
    `)
  })

  test('watch  => unwatch => watch', async () => {
    let epochNumbers: OnEpochNumberParameter[] = []

    let unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    onTestFinished(() => unwatch())

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(2)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        21n,
        22n,
        23n,
      ]
    `)

    epochNumbers = []
    unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(1)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(2)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    unwatch()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        23n,
        24n,
        25n,
      ]
    `)
  })

  test('multiple watchers', async () => {
    let epochNumbers: OnEpochNumberParameter[] = []
    let unwatch1 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    let unwatch2 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    let unwatch3 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    onTestFinished(() => {
      unwatch1()
      unwatch2()
      unwatch3()
    })

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(6)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(9)

    unwatch1()
    unwatch2()
    unwatch3()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        25n,
        25n,
        25n,
        26n,
        26n,
        26n,
        27n,
        27n,
        27n,
      ]
    `)

    epochNumbers = []
    unwatch1 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    unwatch2 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    unwatch3 = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })

    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(3)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(6)
    await mine(client, { blocks: 1 })
    await expect.poll(() => epochNumbers.length, { interval: 10 }).toBe(9)

    unwatch1()
    unwatch2()
    unwatch3()
    expect(epochNumbers).toMatchInlineSnapshot(`
      [
        27n,
        27n,
        27n,
        28n,
        28n,
        28n,
        29n,
        29n,
        29n,
      ]
    `)
  })

  test('immediately unwatch', async () => {
    const epochNumbers: OnEpochNumberParameter[] = []

    const unwatch = watchEpochNumber(client, {
      onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      poll: true,
      pollingInterval: 10,
    })
    unwatch()
    await mine(client, { blocks: 1 })
    await wait(40)
    expect(epochNumbers).toMatchInlineSnapshot('[]')
  })
})

describe('subscribe', () => {
  beforeAll(async () => {
    await devConflux.listen()
  })

  test('default (webSocket cfx_subscribe epochs)', async () => {
    const wsClient = createClient({
      chain: devConflux.chain,
      transport: webSocket(devConflux.rpcUrl.ws, {
        keepAlive: false,
        reconnect: false,
      }),
    })

    const rpcClient = await wsClient.transport.getRpcClient()
    const epochNumbers: OnEpochNumberParameter[] = []
    let unwatch: (() => void) | undefined
    try {
      unwatch = watchEpochNumber(wsClient, {
        onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      })

      await vi.waitFor(() => {
        expect(rpcClient.subscriptions.size).toBe(1)
      })

      await mine(client, { blocks: 1 })
      await mine(client, { blocks: 1 })

      await vi.waitFor(() => {
        expect(epochNumbers.length).toBeGreaterThanOrEqual(2)
      })
      expect(epochNumbers[1]).toBeGreaterThan(epochNumbers[0])
    } finally {
      unwatch?.()
      rpcClient.close()
    }
  })

  test('falls back to polling for epochTag unsupported by cfx_subscribe', async () => {
    const wsClient = createClient({
      chain: devConflux.chain,
      pollingInterval: 100,
      transport: webSocket(devConflux.rpcUrl.ws, {
        keepAlive: false,
        reconnect: false,
      }),
    })

    const rpcClient = await wsClient.transport.getRpcClient()
    const epochNumbers: OnEpochNumberParameter[] = []
    let unwatch: (() => void) | undefined
    try {
      unwatch = watchEpochNumber(wsClient, {
        epochTag: 'earliest',
        onEpochNumber: (epochNumber) => epochNumbers.push(epochNumber),
      })

      await vi.waitFor(() => {
        expect(epochNumbers.length).toBeGreaterThanOrEqual(1)
      })
      expect(epochNumbers[0]).toBe(0n)
      expect(rpcClient.subscriptions.size).toBe(0)
    } finally {
      unwatch?.()
      rpcClient.close()
    }
  })
})
