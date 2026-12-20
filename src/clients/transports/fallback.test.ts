import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { custom } from './custom.js'
import { fallback } from './fallback.js'

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

describe('fallback transport', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  test('ranks transports using cfx_epochNumber by default (not net_listening)', async () => {
    const seenMethodsA: string[] = []
    const seenMethodsB: string[] = []

    const unhealthy = custom({
      async request({ method }: { method: string }) {
        seenMethodsA.push(method)
        await delay(10)
        throw new Error('node down')
      },
    })
    const healthy = custom({
      async request({ method }: { method: string }) {
        seenMethodsB.push(method)
        await delay(5)
        if (method === 'cfx_epochNumber') return '0x10'
        return 'from-healthy'
      },
    })

    const transport = fallback([unhealthy, healthy], {
      rank: { interval: 60_000, sampleCount: 1 },
    })({ retryCount: 0 })

    // Advance fake timers past both ping delays so the first ranking sample settles.
    await vi.advanceTimersByTimeAsync(15)

    expect(seenMethodsA).toEqual(['cfx_epochNumber'])
    expect(seenMethodsB).toEqual(['cfx_epochNumber'])
    expect(seenMethodsA).not.toContain('net_listening')
    expect(seenMethodsB).not.toContain('net_listening')

    // After ranking, `healthy` should be promoted to first and handle requests directly.
    seenMethodsA.length = 0
    seenMethodsB.length = 0
    const pending = transport.request({ method: 'cfx_clientVersion' })
    await vi.advanceTimersByTimeAsync(5)
    expect(await pending).toBe('from-healthy')
    expect(seenMethodsA).toEqual([])
    expect(seenMethodsB).toEqual(['cfx_clientVersion'])
  })

  test('supports rank: true shorthand with cfx_epochNumber default ping', async () => {
    const seenMethods: string[] = []

    const transport = fallback(
      [
        custom({
          async request({ method }: { method: string }) {
            seenMethods.push(method)
            return '0x1'
          },
        }),
      ],
      { rank: true },
    )({ pollingInterval: 60_000, retryCount: 0 })

    await vi.advanceTimersByTimeAsync(0)

    expect(seenMethods).toEqual(['cfx_epochNumber'])
    expect(transport.config.type).toBe('fallback')
  })

  test('allows overriding rank.ping', async () => {
    const seenMethods: string[] = []

    fallback(
      [
        custom({
          async request({ method }: { method: string }) {
            seenMethods.push(method)
            return 'conflux-rust/v3'
          },
        }),
      ],
      {
        rank: {
          interval: 60_000,
          ping: ({ transport }) =>
            transport.request({ method: 'cfx_clientVersion' }),
        },
      },
    )({ retryCount: 0 })

    await vi.advanceTimersByTimeAsync(0)

    expect(seenMethods).toEqual(['cfx_clientVersion'])
  })
})
