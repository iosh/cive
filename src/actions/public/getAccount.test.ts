import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { getAccount } from './getAccount.js'

const sourceAccount = getTestAccount(accounts[0])
const targetAccount = getTestAccount(accounts[1])
const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(
    await getAccount(client, { address: sourceAccount.address }),
  ).toMatchInlineSnapshot(`
    {
      "accumulatedInterestReturn": 0n,
      "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "admin": "net201029:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadwnf1hcg",
      "balance": 10000000000000000000000n,
      "codeHash": "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
      "collateralForStorage": 0n,
      "nonce": 0n,
      "stakingBalance": 0n,
    }
  `)
  expect(
    await getAccount(client, { address: targetAccount.address }),
  ).toMatchInlineSnapshot(`
    {
      "accumulatedInterestReturn": 0n,
      "address": "net201029:aamx7s8g19hs0zg2793wkv6bfefkmng0bubdy0txaa",
      "admin": "net201029:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaadwnf1hcg",
      "balance": 10000000000000000000000n,
      "codeHash": "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
      "collateralForStorage": 0n,
      "nonce": 0n,
      "stakingBalance": 0n,
    }
  `)
})
