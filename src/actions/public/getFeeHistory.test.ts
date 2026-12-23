import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { mine } from '../test/mine.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getFeeHistory } from './getFeeHistory.js'

const client = devConflux.getClient()

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

const sourceAccount = getTestAccount(accounts[0])

test('default', async () => {
  await sendTransaction(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: 0n,
  })
  await mine(client, { blocks: 6 })

  const feeHistory = await getFeeHistory(client, {
    epochCount: 4,
    rewardPercentiles: [25, 75],
  })

  expect(typeof feeHistory.oldestEpoch).toBe('bigint')
  expect(feeHistory.oldestEpoch).toBeGreaterThanOrEqual(0n)
  expect(feeHistory.baseFeePerGas.length).toBeGreaterThanOrEqual(2)
  for (const baseFee of feeHistory.baseFeePerGas) {
    expect(typeof baseFee).toBe('bigint')
  }
  expect(feeHistory.gasUsedRatio.length).toBe(
    feeHistory.baseFeePerGas.length - 1,
  )
  for (const ratio of feeHistory.gasUsedRatio) {
    expect(typeof ratio).toBe('number')
  }
  expect(feeHistory.reward).toBeDefined()
  expect(feeHistory.reward?.length).toBe(feeHistory.gasUsedRatio.length)
  for (const entry of feeHistory.reward ?? []) {
    expect(entry.length).toBe(2)
    for (const value of entry) {
      expect(typeof value).toBe('bigint')
    }
  }
})

test('args: epochNumber', async () => {
  const feeHistory = await getFeeHistory(client, {
    epochCount: 2,
    epochNumber: 2n,
    rewardPercentiles: [50],
  })

  expect(feeHistory.oldestEpoch).toBe(1n)
  expect(feeHistory.gasUsedRatio.length).toBe(2)
  expect(feeHistory.baseFeePerGas.length).toBe(3)
})
