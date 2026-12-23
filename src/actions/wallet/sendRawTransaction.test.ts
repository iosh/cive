import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { parseCFX } from '../../utils/unit/parseCFX.js'
import { getBalance } from '../public/getBalance.js'
import { getTransactionReceipt } from '../public/getTransactionReceipt.js'
import { mine } from '../test/mine.js'
import { prepareTransactionRequest } from './prepareTransactionRequest.js'
import { sendRawTransaction } from './sendRawTransaction.js'

const client = devConflux.getClient()
const sourceAccount = getTestAccount(accounts[0])
const targetAccount = accounts[1]

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const beforeBalance = await getBalance(client, {
    address: targetAccount.base32Address,
  })

  const request = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: targetAccount.base32Address,
    value: parseCFX('1'),
  })
  const serializedTransaction = await sourceAccount.signTransaction(request)
  const hash = await sendRawTransaction(client, { serializedTransaction })

  expect(hash).toMatch(/^0x[0-9a-f]{64}$/)

  await mine(client, { blocks: 5 })

  const receipt = await getTransactionReceipt(client, { hash })
  expect(receipt.outcomeStatus).toBe('success')

  const afterBalance = await getBalance(client, {
    address: targetAccount.base32Address,
  })
  expect(afterBalance - beforeBalance).toBe(parseCFX('1'))
})
