import { numberToHex, toEventSelector } from 'viem'
import { expect, expectTypeOf, onTestFinished, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { Test20 } from '~test/src/contracts/Test20.js'
import { deployTest20 } from '~test/src/utils.js'
import type { Address } from '../../accounts/types.js'
import { createPublicClient } from '../../clients/createPublicClient.js'
import { custom } from '../../clients/transports/custom.js'
import { http } from '../../clients/transports/http.js'
import { webSocket } from '../../clients/transports/webSocket.js'
import { parseAbi, parseAbiItem } from '../../types/abitype.js'
import { encodeFunctionData } from '../../utils/abi/encodeFunctionData.js'
import { getContract } from '../getContract.js'
import { mine } from '../test/mine.js'
import { reorg } from '../test/reorg.js'
import { prepareTransactionRequest } from '../wallet/prepareTransactionRequest.js'
import { writeContract } from '../wallet/writeContract.js'
import { getBlock } from './getBlock.js'
import { watchEvent } from './watchEvent.js'

test('reports the first invalid epoch before replacement logs and on an empty branch', async () => {
  await devConflux.start()
  onTestFinished(() => devConflux.stop())
  const urls = await devConflux.listen()
  const client = devConflux.getClient({ account: getTestAccount(accounts[0]) })
  const { contractCreated } = await deployTest20(client)
  const address = contractCreated!
  const to = accounts[1].base32Address
  await mine(client)
  const root = await getBlock(client, { epochTag: 'latest_mined' })
  const replacement = await prepareTransactionRequest(client, {
    to: address,
    data: encodeFunctionData({
      abi: Test20.abi,
      functionName: 'mint',
      args: [to, 23n],
    }),
  })

  const wsClient = createPublicClient({
    transport: webSocket(urls.ws, { keepAlive: false, reconnect: false }),
  })
  const socket = await wsClient.transport.getRpcClient()
  onTestFinished(() => socket.close())
  const contract = getContract({ abi: Test20.abi, address, client: wsClient })
  const subscribed: unknown[] = []
  const polled: unknown[] = []
  const onError = vi.fn()
  const listenerError = new Error('Failed to roll back')
  const onListenerError = vi.fn()
  onTestFinished(
    contract.watchEvent.Transfer(
      { to },
      {
        strict: true,
        onLogs: vi.fn(),
        onReorg() {
          throw listenerError
        },
        onError: onListenerError,
      },
    ),
  )
  onTestFinished(
    contract.watchEvent.Transfer(
      { to },
      {
        poll: false,
        strict: true,
        onLogs(logs) {
          expectTypeOf(logs[0].args.to).toEqualTypeOf<Address>()
          subscribed.push(logs)
        },
        onReorg: (reorg) => subscribed.push(reorg),
        onError,
      },
    ),
  )
  const httpClient = createPublicClient({
    transport: http(urls.http),
    pollingInterval: 10,
  })
  const getChanges = vi.spyOn(httpClient, 'getFilterChanges')
  onTestFinished(
    watchEvent(httpClient, {
      event: parseAbiItem(
        'event Transfer(address indexed from, address indexed to, uint256 value)',
      ),
      address: [address],
      args: { to },
      onLogs(logs) {
        expectTypeOf(logs[0].args.to).toEqualTypeOf<Address | undefined>()
        polled.push(logs)
      },
      onReorg: (reorg) => polled.push(reorg),
      onError,
    }),
  )
  await vi.waitFor(() => {
    expect(socket.subscriptions.size).toBe(1)
    expect(getChanges).toHaveBeenCalled()
  })

  const epochNumber = root.epochNumber + 1n
  const transfer = (value: bigint) => [
    { address, epochNumber, eventName: 'Transfer', args: { to, value } },
  ]
  const expectChanges = (...expected: unknown[]) =>
    vi.waitFor(() => {
      expect(subscribed).toMatchObject(expected)
      expect(polled).toMatchObject(expected)
    })
  for (const recipient of [to, accounts[2].base32Address])
    await writeContract(client, {
      address,
      abi: Test20.abi,
      functionName: 'mint',
      args: [recipient, 17n],
    })
  await mine(client, { blocks: 6 })
  await expectChanges(transfer(17n))

  const rollback = { fromEpoch: epochNumber }
  await reorg(client, {
    depth: 6,
    transactions: [{ block: 0, transaction: replacement }],
  })
  await expectChanges(transfer(17n), rollback, transfer(23n))
  await reorg(client, { depth: 6 })
  await expectChanges(transfer(17n), rollback, transfer(23n), rollback)
  expect(onListenerError).toHaveBeenCalledTimes(2)
  expect(onListenerError).toHaveBeenCalledWith(listenerError)
  expect(onError).not.toHaveBeenCalled()
})

test('selects overloads by indexed arguments and skips invalid strict logs', () => {
  const abi = parseAbi([
    'event Changed(uint256 indexed value)',
    'event Changed(bool indexed value, bool enabled)',
    'event Changed(uint128 indexed value)',
  ])
  const address = accounts[0].base32Address
  const client = createPublicClient({ transport: webSocket('ws://localhost') })
  const subscribe = vi.spyOn(client.transport, 'subscribe').mockResolvedValue({
    subscriptionId: '0x1',
    unsubscribe: async () => ({ id: 1, jsonrpc: '2.0', result: true }),
  })
  const contract = getContract({ abi, address, client })
  const onLogs = vi.fn()
  const stopAll = contract.watchEvent.Changed({}, { onLogs })
  const signatures = abi.map((event) => toEventSelector(event))
  expect(subscribe.mock.calls[0][0].params).toEqual([
    'logs',
    { address, topics: [signatures] },
  ])
  stopAll()

  const stopFlag = contract.watchEvent.Changed(
    { value: true },
    { strict: true, onLogs },
  )
  const { params, onData } = subscribe.mock.calls[1][0]
  const word = (value: number) => numberToHex(value, { size: 32 })
  const topics = [signatures[1], word(1)]
  expect(params).toEqual(['logs', { address, topics }])
  for (const enabled of [2, 1])
    onData({
      id: 1,
      jsonrpc: '2.0',
      result: { address, topics, data: word(enabled) },
    })
  expect(onLogs).toHaveBeenCalledTimes(1)
  expect(onLogs.mock.calls[0][0]).toMatchObject([
    { args: { value: true, enabled: true } },
  ])
  stopFlag()

  expect(() => contract.watchEvent.Changed({ value: 1n }, { onLogs })).toThrow(
    'Narrow the ABI',
  )
})

test.each([
  { code: -32601, message: 'Method not found' },
  { code: -32600, message: 'Filter not found' },
])('stops on $message and cleans up cancelled filters', async (error) => {
  vi.useFakeTimers()
  onTestFinished(() => {
    vi.useRealTimers()
  })
  const calls: string[] = []
  const client = createPublicClient({
    pollingInterval: 10,
    transport: custom({
      async request({ method }: { method: string }) {
        calls.push(method)
        if (method === 'cfx_newFilter') return '0x1'
        if (method === 'cfx_uninstallFilter') return true
        throw Object.assign(new Error(error.message), { code: error.code })
      },
    }),
  })
  const onError = vi.fn()
  const onLogs = vi.fn()
  const unwatch = client.watchEvent({ onLogs, onError })
  await vi.advanceTimersByTimeAsync(10)
  expect(onError).toHaveBeenCalledTimes(1)
  expect(calls).toEqual([
    'cfx_newFilter',
    'cfx_getFilterChanges',
    'cfx_uninstallFilter',
  ])
  expect(vi.getTimerCount()).toBe(0)

  calls.length = 0
  const cancel = client.watchEvent({ onLogs, onError })
  unwatch()
  cancel()
  await vi.advanceTimersByTimeAsync(0)
  expect(calls).toEqual(['cfx_newFilter', 'cfx_uninstallFilter'])
  expect(vi.getTimerCount()).toBe(0)
  expect(onLogs).not.toHaveBeenCalled()
  expect(onError).toHaveBeenCalledTimes(1)
})
