import { expect, test, vi } from 'vitest'
import { mainnet } from '../../chains/index.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import { BlockNotFoundError } from '../../errors/block.js'
import { getChainContractAddress } from '../../utils/chain/getChainContractAddress.js'
import { ChainDoesNotSupportContract } from '../../utils/errors/chain.js'
import { getBalance } from './getBalance.js'
import { getBlock } from './getBlock.js'
import { getEpochNumber } from './getEpochNumber.js'
import { getEpochReceipts } from './getEpochReceipts.js'
import { getFeeBurnt } from './getFeeBurnt.js'
import { getNextNonce } from './getNextNonce.js'
import { getPoSRewardByEpoch } from './getPoSRewardByEpoch.js'
import { getSkippedBlocksByEpoch } from './getSkippedBlocksByEpoch.js'
import { getSupplyInfo } from './getSupplyInfo.js'

const addr = 'cfxtest:acepe88unk7fvs18436178up33hb4zkuf62a9dk1gv' as const
const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const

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

test('getNextNonce skips txpool when epochNumber or epochTag is specified', async () => {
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
})

test('getEpochReceipts returns null when RPC returns null', async () => {
  const request = vi.fn(async (_args: unknown) => null)
  const client = createClient({ transport: custom({ request }) })

  expect(await getEpochReceipts(client, { epochNumber: 0n })).toBeNull()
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
