import type { SocketRpcClient } from 'viem/utils'
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
  vi,
} from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { mine } from '../../actions/test/mine.js'
import { createClient } from '../createClient.js'
import { webSocket } from './webSocket.js'

type MockSocketInstance = EventTarget & {
  readyState: number
  url: string
  sent: any[]
  receive(payload: unknown): void
  close(): void
}

function createMockWebSocket(
  onSend?: (socket: MockSocketInstance, body: any) => void,
) {
  const instances: MockSocketInstance[] = []

  class MockWebSocket extends EventTarget {
    static CONNECTING = 0
    static OPEN = 1
    static CLOSING = 2
    static CLOSED = 3

    CONNECTING = 0
    OPEN = 1
    CLOSING = 2
    CLOSED = 3

    readyState = MockWebSocket.CONNECTING
    url: string
    sent: any[] = []

    constructor(url: string) {
      super()
      this.url = url
      instances.push(this)
      queueMicrotask(() => {
        if (this.readyState !== MockWebSocket.CONNECTING) return
        this.readyState = MockWebSocket.OPEN
        this.dispatchEvent(new Event('open'))
      })
    }

    send(raw: string) {
      const parsed = JSON.parse(raw)
      this.sent.push(parsed)
      onSend?.(this, parsed)
    }

    receive(payload: unknown) {
      this.dispatchEvent(
        new MessageEvent('message', { data: JSON.stringify(payload) }),
      )
    }

    close() {
      if (this.readyState === MockWebSocket.CLOSED) return
      this.readyState = MockWebSocket.CLOSED
      this.dispatchEvent(new Event('close'))
    }
  }

  return { MockWebSocket, instances }
}

describe('webSocket transport (wire protocol)', () => {
  const openClients: SocketRpcClient<WebSocket>[] = []

  afterEach(() => {
    for (const client of openClients.splice(0)) client.close()
    vi.clearAllTimers()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  test('uses cfx_subscribe / cfx_subscription / cfx_unsubscribe and re-subscribes on reconnect', async () => {
    vi.useFakeTimers()

    let subCounter = 0
    const { MockWebSocket, instances } = createMockWebSocket((socket, body) => {
      queueMicrotask(() => {
        if (body.method === 'cfx_subscribe') {
          subCounter++
          socket.receive({
            jsonrpc: '2.0',
            id: body.id,
            result: `0xsub${subCounter}`,
          })
        } else if (body.method === 'cfx_unsubscribe') {
          socket.receive({
            jsonrpc: '2.0',
            id: body.id,
            result: true,
          })
        } else if (body.method === 'cfx_epochNumber' && body.id !== null) {
          socket.receive({
            jsonrpc: '2.0',
            id: body.id,
            result: '0x5',
          })
        }
      })
    })
    vi.stubGlobal('WebSocket', MockWebSocket)

    const url = 'ws://mock.conflux.local:12535/pubsub'
    const transport = webSocket(url, {
      keepAlive: false,
      reconnect: { attempts: 2, delay: 50 },
    })({ retryCount: 0 })

    const rpcClientPromise = transport.value!.getRpcClient()
    await vi.advanceTimersByTimeAsync(0)
    openClients.push(await rpcClientPromise)

    // Share one underlying WebSocket across request() and subscribe()
    const epoch = await transport.request({ method: 'cfx_epochNumber' })
    expect(epoch).toBe('0x5')

    const received: any[] = []
    const sub = await transport.value!.subscribe({
      params: ['epochs', 'latest_state'],
      onData(data) {
        received.push(data)
      },
    })

    expect(instances).toHaveLength(1)
    expect(sub.subscriptionId).toBe('0xsub1')

    const firstSocket = instances[0]
    expect(firstSocket.sent[1]).toMatchObject({
      method: 'cfx_subscribe',
      params: ['epochs', 'latest_state'],
    })

    // Incoming `cfx_subscription` notification should be delivered to onData
    firstSocket.receive({
      jsonrpc: '2.0',
      method: 'cfx_subscription',
      params: {
        subscription: '0xsub1',
        result: { epochNumber: '0x6', epochHashesOrdered: ['0xabc'] },
      },
    })
    expect(received).toEqual([
      {
        subscription: '0xsub1',
        result: { epochNumber: '0x6', epochHashesOrdered: ['0xabc'] },
      },
    ])

    // Simulate disconnect -> reconnect should re-send `cfx_subscribe` and update `subscriptionId`
    firstSocket.close()
    await vi.advanceTimersByTimeAsync(50)

    expect(instances).toHaveLength(2)
    expect(sub.subscriptionId).toBe('0xsub2')

    const secondSocket = instances[1]
    expect(secondSocket.sent[0]).toMatchObject({
      method: 'cfx_subscribe',
      params: ['epochs', 'latest_state'],
    })

    // Notifications on the new subscriptionId should be delivered
    secondSocket.receive({
      jsonrpc: '2.0',
      method: 'cfx_subscription',
      params: {
        subscription: '0xsub2',
        result: { epochNumber: '0x7', epochHashesOrdered: ['0xdef'] },
      },
    })
    expect(received).toHaveLength(2)
    expect(received[1].result.epochNumber).toBe('0x7')

    // Unsubscribe should send `cfx_unsubscribe` with the latest subscriptionId
    const unsubRes = await sub.unsubscribe()
    expect(unsubRes.result).toBe(true)
    expect(secondSocket.sent[1]).toMatchObject({
      method: 'cfx_unsubscribe',
      params: ['0xsub2'],
    })
  })

  test('keepAlive pings cfx_epochNumber instead of net_version', async () => {
    vi.useFakeTimers()

    const { MockWebSocket, instances } = createMockWebSocket()
    vi.stubGlobal('WebSocket', MockWebSocket)

    const url = 'ws://mock.conflux.local:12535/keepalive'
    const transport = webSocket(url, {
      keepAlive: { interval: 1_000 },
      reconnect: false,
    })({ retryCount: 0 })

    const rpcClientPromise = transport.value!.getRpcClient()
    await vi.advanceTimersByTimeAsync(0)
    openClients.push(await rpcClientPromise)
    const socket = instances[0]

    await vi.advanceTimersByTimeAsync(1_000)

    expect(socket.sent).toHaveLength(1)
    expect(socket.sent[0]).toMatchObject({
      jsonrpc: '2.0',
      id: null,
      method: 'cfx_epochNumber',
      params: [],
    })
  })
})

describe('webSocket transport (integration with local Conflux node)', () => {
  const httpClient = devConflux.getClient()

  beforeAll(async () => {
    await devConflux.start()
    await devConflux.listen()
  })

  afterAll(async () => {
    await devConflux.stop()
  })

  test('performs RPC requests and cfx_subscribe / cfx_unsubscribe against local node', async () => {
    const wsClient = createClient({
      chain: devConflux.chain,
      transport: webSocket(devConflux.rpcUrl.ws, {
        keepAlive: false,
        reconnect: false,
      }),
    })

    const rpcClient = await wsClient.transport.getRpcClient()
    let unsubscribe: (() => Promise<any>) | undefined
    try {
      const epochHex = await wsClient.request({ method: 'cfx_epochNumber' })
      expect(epochHex).toMatch(/^0x[0-9a-f]+$/)

      const epochs: any[] = []
      const sub = await wsClient.transport.subscribe({
        params: ['epochs'],
        onData(data) {
          epochs.push(data)
        },
      })
      unsubscribe = sub.unsubscribe
      expect(sub.subscriptionId).toBeTruthy()

      await mine(httpClient, { blocks: 2 })
      await vi.waitFor(() => {
        expect(epochs.length).toBeGreaterThanOrEqual(1)
      })
      expect(epochs[0].result.epochNumber).toMatch(/^0x[0-9a-f]+$/)

      const unsubResult = await unsubscribe()
      unsubscribe = undefined
      expect(unsubResult.result).toBe(true)

      const countBeforeMine = epochs.length
      await mine(httpClient, { blocks: 1 })
      // Round-trip on the same WebSocket connection flushes any in-flight frames
      await wsClient.request({ method: 'cfx_epochNumber' })
      expect(epochs.length).toBe(countBeforeMine)
    } finally {
      await unsubscribe?.()
      rpcClient.close()
    }
  })
})
