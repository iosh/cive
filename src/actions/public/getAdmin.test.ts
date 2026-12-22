import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'

import { accounts, getTestAccount } from '../../../test/src/constants.js'

import { deployTest20 } from '../../../test/src/utils.js'
import { mine } from '../test/mine.js'
import { getAdmin } from './getAdmin.js'
import { getBlock } from './getBlock.js'

const sourceAccount = getTestAccount(accounts[0])
const client = devConflux.getClient({ account: sourceAccount })

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const { contractCreated } = await deployTest20(client)

  expect(
    await getAdmin(client, { address: contractCreated! }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )
})

test('args epoch tag', async () => {
  const { contractCreated } = await deployTest20(client)
  await mine(client, { blocks: 100 })
  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochTag: 'earliest',
    }),
  ).toMatchInlineSnapshot('null')
  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochTag: 'latest_checkpoint',
    }),
  ).toMatchInlineSnapshot('null')

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochTag: 'latest_confirmed',
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochTag: 'latest_state',
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )
})

test('args epoch number', async () => {
  const { contractCreated } = await deployTest20(client)
  const block = await getBlock(client)
  await mine(client, { blocks: 100 })
  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochNumber: block.blockNumber - 5n,
    }),
  ).toMatchInlineSnapshot('null')

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochNumber: block.blockNumber + 10n,
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochNumber: block.blockNumber + 20n,
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochNumber: block.blockNumber + 50n,
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )

  expect(
    await getAdmin(client, {
      address: contractCreated!,
      epochNumber: block.blockNumber + 100n,
    }),
  ).toMatchInlineSnapshot(
    `"net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x"`,
  )
})
