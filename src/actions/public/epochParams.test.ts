import { expect, expectTypeOf, test, vi } from 'vitest'
import { mainnet } from '../../chains/index.js'
import { createClient } from '../../clients/createClient.js'
import { createPublicClient } from '../../clients/createPublicClient.js'
import { custom } from '../../clients/transports/custom.js'
import { BlockNotFoundError } from '../../errors/block.js'
import type { PublicRpcSchema } from '../../types/eip1193.js'
import { getChainContractAddress } from '../../utils/chain/getChainContractAddress.js'
import { ChainDoesNotSupportContract } from '../../utils/errors/chain.js'
import { type GetBalanceParameters, getBalance } from './getBalance.js'
import { getBlock } from './getBlock.js'
import { getEpochNumber } from './getEpochNumber.js'
import { getFeeBurnt } from './getFeeBurnt.js'
import { getNextNonce } from './getNextNonce.js'
import { getPoSRewardByEpoch } from './getPoSRewardByEpoch.js'
import { getSkippedBlocksByEpoch } from './getSkippedBlocksByEpoch.js'
import { getSupplyInfo } from './getSupplyInfo.js'

const addr = 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv' as const
const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const

test('RPC selectors use plain tags, not tags inside objects', () => {
  type Balance = Extract<PublicRpcSchema[number], { Method: 'cfx_getBalance' }>
  type Receipts = Extract<
    PublicRpcSchema[number],
    { Method: 'cfx_getEpochReceipts' }
  >
  type Selector = Balance['Parameters'][1]
  expectTypeOf<{
    blockHash: typeof hash
    epochTag: 'earliest'
  }>().not.toExtend<Selector>()
  expectTypeOf<{
    epochNumber: '0x0'
    requirePivot: false
  }>().not.toExtend<Selector>()
  expectTypeOf<'latest_mined'>().not.toExtend<Selector>()
  expectTypeOf<'latest_mined'>().toExtend<Receipts['Parameters'][0]>()
})

test('passes block selectors directly to the six supported RPCs', async () => {
  const request = vi.fn(async ({ method }: { method: string }) =>
    method === 'cfx_getEpochReceipts' ? null : '0x0',
  )
  const client = createPublicClient({ transport: custom({ request }) })
  const selector = { blockHash: hash, requirePivot: false }

  await client.getBalance({ address: addr, blockHash: hash })
  await client.getCode({ address: addr, blockHash: hash, requirePivot: true })
  await client.getStorageAt({ address: addr, slot: '0x2', ...selector })
  await client.getNextNonce({ address: addr, ...selector })
  await client.call({ to: addr, epochHeight: 0n, ...selector })
  expect(
    await client.getEpochReceipts({ ...selector, includeEthReceipts: true }),
  ).toBeNull()

  expect(request.mock.calls.map(([args]) => args)).toStrictEqual([
    { method: 'cfx_getBalance', params: [addr, { blockHash: hash }] },
    {
      method: 'cfx_getCode',
      params: [addr, { blockHash: hash, requirePivot: true }],
    },
    { method: 'cfx_getStorageAt', params: [addr, '0x2', selector] },
    { method: 'cfx_getNextNonce', params: [addr, selector] },
    {
      method: 'cfx_call',
      params: [{ to: addr, epochHeight: '0x0' }, selector],
    },
    { method: 'cfx_getEpochReceipts', params: [selector, true] },
  ])
})

test('rejects conflicting selectors and requirePivot without a hash', async () => {
  const request = vi.fn()
  const client = createClient({ transport: custom({ request }) })
  const mixed = { address: addr, blockHash: hash, epochNumber: 0n }
  const missing = { address: addr, requirePivot: false }
  expectTypeOf(mixed).not.toExtend<GetBalanceParameters>()
  expectTypeOf(missing).not.toExtend<GetBalanceParameters>()
  await expect(getBalance(client, mixed as never)).rejects.toThrow('Only one')
  await expect(getNextNonce(client, missing as never)).rejects.toThrow(
    'requires `blockHash`',
  )
  expect(request).not.toHaveBeenCalled()
})

test('preserves epochNumber: 0n and allows latest_finalized', async () => {
  const request = vi.fn(async (_args: unknown) => '0x0')
  const client = createClient({ transport: custom({ request }) })

  await getBalance(client, { address: addr, epochNumber: 0n })
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'cfx_getBalance',
    params: [addr, '0x0'],
  })

  await getBalance(client, { address: addr, epochTag: 'latest_finalized' })
  expect(request.mock.calls[1]?.[0]).toEqual({
    method: 'cfx_getBalance',
    params: [addr, 'latest_finalized'],
  })
})

test('getEpochNumber supports latest_confirmed and latest_finalized', async () => {
  const request = vi.fn(async (_args: unknown) => '0x7')
  const client = createClient({ transport: custom({ request }) })

  expect(await getEpochNumber(client, { epochTag: 'latest_confirmed' })).toBe(
    7n,
  )
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'cfx_epochNumber',
    params: ['latest_confirmed'],
  })
})

test('getSkippedBlocksByEpoch returns block hashes directly', async () => {
  const request = vi.fn(async (_args: unknown) => [hash])
  const client = createClient({ transport: custom({ request }) })

  expect(await getSkippedBlocksByEpoch(client, { epochNumber: 0n })).toEqual([
    hash,
  ])
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'cfx_getSkippedBlocksByEpoch',
    params: ['0x0'],
  })
})

test('getSupplyInfo and getFeeBurnt accept optional epoch params', async () => {
  const request = vi.fn(async (args: { method: string }) => {
    if (args.method === 'cfx_getFeeBurnt') return '0x10'
    return {
      totalIssued: '0x1',
      totalCirculating: '0x2',
      totalStaking: '0x3',
      totalCollateral: '0x4',
      totalEspaceTokens: '0x5',
    }
  })
  const client = createClient({ transport: custom({ request }) })

  expect(await getFeeBurnt(client)).toBe(16n)
  expect(request.mock.calls[0]?.[0]).toEqual({ method: 'cfx_getFeeBurnt' })

  expect(await getFeeBurnt(client, { epochTag: 'latest_finalized' })).toBe(16n)
  expect(request.mock.calls[1]?.[0]).toEqual({
    method: 'cfx_getFeeBurnt',
    params: ['latest_finalized'],
  })

  await getSupplyInfo(client, { epochNumber: 0n })
  expect(request.mock.calls[2]?.[0]).toEqual({
    method: 'cfx_getSupplyInfo',
    params: ['0x0'],
  })
})

test('getNextNonce skips txpool for explicit state queries', async () => {
  const request = vi.fn(async (_args: unknown) => '0x2')
  const client = createClient({ transport: custom({ request }) })

  expect(await getNextNonce(client, { address: addr })).toBe(2)
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'txpool_nextNonce',
    params: [addr],
  })

  expect(await getNextNonce(client, { address: addr, epochNumber: 0n })).toBe(2)
  expect(request.mock.calls[1]?.[0]).toEqual({
    method: 'cfx_getNextNonce',
    params: [addr, '0x0'],
  })

  expect(
    await getNextNonce(client, { address: addr, epochTag: 'latest_finalized' }),
  ).toBe(2)
  expect(request.mock.calls[2]?.[0]).toEqual({
    method: 'cfx_getNextNonce',
    params: [addr, 'latest_finalized'],
  })

  await getNextNonce(client, {
    address: addr,
    blockHash: hash,
    tryTxPool: true,
  })
  expect(request.mock.calls[3]?.[0]).toEqual({
    method: 'cfx_getNextNonce',
    params: [addr, { blockHash: hash }],
  })
})

test('getNextNonce falls back to the requested epoch when the pool is unavailable', async () => {
  const request = vi.fn(async ({ method }: { method: string }) => {
    if (method === 'txpool_nextNonce')
      throw Object.assign(new Error('Method not found'), { code: -32601 })
    return '0x0'
  })
  const client = createClient({ transport: custom({ request }) })

  expect(
    await getNextNonce(client, {
      address: addr,
      epochNumber: 0n,
      tryTxPool: true,
    }),
  ).toBe(0)
  expect(request.mock.calls.map(([args]) => args)).toEqual([
    { method: 'txpool_nextNonce', params: [addr] },
    { method: 'cfx_getNextNonce', params: [addr, '0x0'] },
  ])
})

test('getPoSRewardByEpoch defaults to latest_state and preserves 0n', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const client = createClient({ transport: custom({ request }) })

  expect(await getPoSRewardByEpoch(client)).toBeUndefined()
  expect(request.mock.calls[0]?.[0]).toEqual({
    method: 'cfx_getPoSRewardByEpoch',
    params: ['latest_state'],
  })

  expect(await getPoSRewardByEpoch(client, { epochNumber: 0n })).toBeUndefined()
  expect(request.mock.calls[1]?.[0]).toEqual({
    method: 'cfx_getPoSRewardByEpoch',
    params: ['0x0'],
  })
})

test('BlockNotFoundError and getChainContractAddress preserve 0n', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const client = createClient({ transport: custom({ request }) })

  await expect(getBlock(client, { blockNumber: 0n })).rejects.toThrowError(
    'Block at number "0" could not be found.',
  )
  expect(new BlockNotFoundError({ epochNumber: 0n }).message).toContain(
    'Epoch at number "0" could not be found.',
  )
  expect(() =>
    getChainContractAddress({
      chain: mainnet,
      contract: 'multicall3',
      epochNumber: 0n,
    }),
  ).toThrowError(ChainDoesNotSupportContract)
})
