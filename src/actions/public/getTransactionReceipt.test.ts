import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { Test20 } from '~test/src/contracts/Test20.js'
import { mine } from '../test/mine.js'
import { deployContract } from '../wallet/deployContract.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { writeContract } from '../wallet/writeContract.js'
import { getTransactionReceipt } from './getTransactionReceipt.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

const sourceAccount = getTestAccount(accounts[0])

test('default', async () => {
  const hash = await sendTransaction(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: 0n,
  })

  await mine(client, { blocks: 5 })

  const receipt = await getTransactionReceipt(client, { hash })

  expect(Object.keys(receipt).sort()).toMatchInlineSnapshot(`
    [
      "accumulatedGasUsed",
      "blockHash",
      "burntGasFee",
      "contractCreated",
      "effectiveGasPrice",
      "epochNumber",
      "from",
      "gasCoveredBySponsor",
      "gasFee",
      "gasUsed",
      "index",
      "logs",
      "logsBloom",
      "outcomeStatus",
      "stateRoot",
      "storageCollateralized",
      "storageCoveredBySponsor",
      "storageReleased",
      "to",
      "transactionHash",
      "txExecErrorMsg",
      "type",
    ]
  `)

  expect(receipt.type).toMatchInlineSnapshot(`"eip1559"`)
  expect(receipt.outcomeStatus).toBe('success')
  expect(typeof receipt.accumulatedGasUsed).toBe('bigint')
  expect(receipt.accumulatedGasUsed).toBeGreaterThanOrEqual(receipt.gasUsed)
  expect(receipt.logs).toEqual([])
  expect(receipt.storageReleased).toEqual([])

  expect(receipt.from).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.to).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.transactionHash).toMatchInlineSnapshot(
    `"0x0d3c872b0801f93ac11b28b080fdd046a26e46290bda8ff58fe67efb5ceb51ea"`,
  )

  expect(receipt.epochNumber).toMatchInlineSnapshot('1n')

  expect(receipt.index).toMatchInlineSnapshot('0n')
})

test('1559', async () => {
  await mine(client, { blocks: 10 })
  const hash = await sendTransaction(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: 0n,
  })

  await mine(client, { blocks: 5 })

  const receipt = await getTransactionReceipt(client, { hash })

  expect(Object.keys(receipt)).toMatchInlineSnapshot(`
    [
      "accumulatedGasUsed",
      "blockHash",
      "burntGasFee",
      "contractCreated",
      "effectiveGasPrice",
      "epochNumber",
      "from",
      "gasCoveredBySponsor",
      "gasFee",
      "gasUsed",
      "index",
      "logs",
      "logsBloom",
      "outcomeStatus",
      "stateRoot",
      "storageCollateralized",
      "storageCoveredBySponsor",
      "storageReleased",
      "to",
      "transactionHash",
      "txExecErrorMsg",
      "type",
    ]
  `)

  expect(receipt.type).toMatchInlineSnapshot(`"eip1559"`)
  expect(typeof receipt.accumulatedGasUsed).toBe('bigint')

  expect(receipt.from).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.to).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.epochNumber).toMatchInlineSnapshot('16n')

  expect(receipt.index).toMatchInlineSnapshot('0n')
})

test('contract deployment receipt has null to and contract call has formatted logs', async () => {
  const walletClient = devConflux.getClient({ account: sourceAccount })
  const deployHash = await deployContract(walletClient, {
    abi: Test20.abi,
    bytecode: Test20.bytecode,
    args: [sourceAccount.address],
  })

  await mine(client, { blocks: 5 })

  const deployReceipt = await getTransactionReceipt(client, {
    hash: deployHash,
  })

  expect(deployReceipt.to).toBeNull()
  expect(deployReceipt.contractCreated).toBeTruthy()
  expect(typeof deployReceipt.accumulatedGasUsed).toBe('bigint')
  expect(deployReceipt.storageCollateralized).toBeGreaterThan(0n)

  const mintHash = await writeContract(walletClient, {
    address: deployReceipt.contractCreated!,
    abi: Test20.abi,
    functionName: 'mint',
    args: [sourceAccount.address, 100n],
  })

  await mine(client, { blocks: 5 })

  const mintReceipt = await getTransactionReceipt(client, { hash: mintHash })

  expect(mintReceipt.to).toBe(deployReceipt.contractCreated)
  expect(mintReceipt.logs.length).toBeGreaterThan(0)
  expect(mintReceipt.logs[0].address).toBe(deployReceipt.contractCreated)
  expect(mintReceipt.logs[0].topics.length).toBeGreaterThan(0)
  expect(typeof mintReceipt.accumulatedGasUsed).toBe('bigint')
})
