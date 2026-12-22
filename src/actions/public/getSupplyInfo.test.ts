import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '../../../test/src/constants.js'
import { getSupplyInfo } from './getSupplyInfo.js'

const client = devConflux.getClient({
  account: getTestAccount(accounts[0]),
})
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  expect(await getSupplyInfo(client)).toMatchInlineSnapshot(`
    {
      "totalCirculating": 200030000000000000000000n,
      "totalCollateral": 50062500000000000000n,
      "totalEspaceTokens": 100000000000000000000000n,
      "totalIssued": 5000199980000000000000000000n,
      "totalStaking": 0n,
    }
  `)
})
