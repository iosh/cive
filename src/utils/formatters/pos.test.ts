import { expect, test } from 'vitest'
import { formatPoSAccount, formatPoSBlock, formatPoSStatus } from './pos.js'

const hash =
  '0x1111111111111111111111111111111111111111111111111111111111111111' as const

test('formatPoSBlock formats height and handles null pivotDecision', () => {
  const block = formatPoSBlock({
    hash,
    height: '0x10',
    epoch: '0x2',
    round: '0x3',
    miner: null,
    lastTxNumber: '0x5',
    parentHash: hash,
    pivotDecision: null,
    timestamp: '0x64',
    signatures: [],
  })

  expect(block.height).toBe(16n)
  expect(block.epoch).toBe(2n)
  expect(block.round).toBe(3n)
  expect(block.lastTxNumber).toBe(5n)
  expect(block.pivotDecision).toBeNull()
})

test('formatPoSAccount preserves null forceRetired and formats bigint values', () => {
  const account = formatPoSAccount({
    address: hash,
    blockNumber: '0x1',
    status: {
      availableVotes: '0x0',
      forfeited: '0x0',
      forceRetired: null,
      inQueue: [],
      locked: '0x0',
      outQueue: [],
      unlocked: '0x0',
    },
  })

  expect(account.address).toBe(hash)
  expect(account.status.forceRetired).toBeNull()
})

test('formatPoSStatus handles null latestVoted and formats latestTxNumber', () => {
  const status = formatPoSStatus({
    epoch: '0x1',
    latestCommitted: '0x2',
    latestVoted: null,
    latestTxNumber: '0xa',
    pivotDecision: { height: '0x5', blockHash: hash },
  })

  expect(status.latestVoted).toBeNull()
  expect(status.latestTxNumber).toBe(10n)
})
