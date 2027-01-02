import { keccak256 } from 'viem'
import { assert, afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { serializeTransaction } from '../../utils/transaction/serializeTransaction.js'
import { parseGDrip } from '../../utils/unit/parseGDrip.js'
import { mine } from '../test/mine.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getTransaction } from './getTransaction.js'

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
  })

  await mine(client, { blocks: 5 })

  const tx = await getTransaction(client, { hash })
  expect(Object.keys(tx)).toMatchInlineSnapshot(`
    [
      "accessList",
      "blockHash",
      "chainId",
      "contractCreated",
      "data",
      "epochHeight",
      "from",
      "gas",
      "gasPrice",
      "hash",
      "maxFeePerGas",
      "maxPriorityFeePerGas",
      "nonce",
      "r",
      "s",
      "status",
      "storageLimit",
      "to",
      "transactionIndex",
      "type",
      "v",
      "value",
      "yParity",
    ]
  `)
  expect(tx.type).toMatchInlineSnapshot(`"eip1559"`)
  expect(tx.chainId).toMatchInlineSnapshot('201029')
  expect(tx.data).toMatchInlineSnapshot(`"0x"`)
  expect(tx.to).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )
  expect(tx.from).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )
  expect(tx.hash).toMatchInlineSnapshot(
    `"0x0d3c872b0801f93ac11b28b080fdd046a26e46290bda8ff58fe67efb5ceb51ea"`,
  )
  expect(tx.nonce).toMatchInlineSnapshot('0')
  expect(tx.r).toMatchInlineSnapshot(
    `"0xc8108634de5ffd802745a93b7a9bc72aa073786dfd539a083fbe21b15e309bef"`,
  )
  expect(tx.s).toMatchInlineSnapshot(
    `"0x30a19b22f00c724b50519a7c526872a4bbd30a314f90daa4bd90a470a4ecaa84"`,
  )
})

test('get transaction 1559', async () => {
  await mine(client, { blocks: 10 })
  const maxFeePerGas = parseGDrip('1')
  const maxPriorityFeePerGas = parseGDrip('0.1')
  const hash = await sendTransaction(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    maxFeePerGas,
    maxPriorityFeePerGas,
  })

  await mine(client, { blocks: 5 })

  const tx = await getTransaction(client, { hash })

  expect(Object.keys(tx)).toMatchInlineSnapshot(`
    [
      "accessList",
      "blockHash",
      "chainId",
      "contractCreated",
      "data",
      "epochHeight",
      "from",
      "gas",
      "gasPrice",
      "hash",
      "maxFeePerGas",
      "maxPriorityFeePerGas",
      "nonce",
      "r",
      "s",
      "status",
      "storageLimit",
      "to",
      "transactionIndex",
      "type",
      "v",
      "value",
      "yParity",
    ]
  `)
  expect(tx.type).toMatchInlineSnapshot(`"eip1559"`)
  expect(tx.chainId).toMatchInlineSnapshot('201029')
  expect(tx.data).toMatchInlineSnapshot(`"0x"`)
  expect(tx.maxFeePerGas).toBe(maxFeePerGas)
  expect(tx.maxPriorityFeePerGas).toBe(maxPriorityFeePerGas)
  expect(tx.gasPrice).toBe(maxFeePerGas)
  expect(typeof tx.yParity).toBe('number')
  expect(tx.yParity).toBe(Number(tx.v))

  // The node also reports the fee cap as gasPrice. Only the two CIP-1559
  // fee fields are part of the signed transaction.
  const { epochHeight } = tx
  assert(tx.type === 'eip1559' && epochHeight !== null)
  expect(keccak256(serializeTransaction({ ...tx, epochHeight }))).toBe(hash)
})

test('get transaction legacy omits yParity', async () => {
  const hash = await sendTransaction(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    gasPrice: parseGDrip('1'),
  })

  await mine(client, { blocks: 5 })

  const tx = await getTransaction(client, { hash })
  expect(tx.type).toBe('legacy')
  expect('yParity' in tx).toBe(false)
})
