import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { mine } from '../test/mine.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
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
      "log",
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
      "log",
    ]
  `)

  expect(receipt.type).toMatchInlineSnapshot(`"eip1559"`)

  expect(receipt.from).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.to).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(receipt.epochNumber).toMatchInlineSnapshot('16n')

  expect(receipt.index).toMatchInlineSnapshot('0n')
})
