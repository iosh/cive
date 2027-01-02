import { MaxFeePerGasTooLowError, TipAboveFeeCapError } from 'viem'
import { afterAll, beforeAll, expect, expectTypeOf, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'

import { createWalletClient } from '../../clients/createWalletClient.js'
import { custom } from '../../clients/transports/custom.js'
import type { TransactionRequest } from '../../types/transaction.js'
import { parseCFX } from '../../utils/unit/parseCFX.js'
import { parseGDrip } from '../../utils/unit/parseGDrip.js'
import * as getBlock from '../public/getBlock.js'
import { mine } from '../test/mine.js'
import { prepareTransactionRequest } from './prepareTransactionRequest.js'

const sourceAccount = getTestAccount(accounts[0])
const client = devConflux.getClient({ account: sourceAccount })
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const { nonce: _nonce, ...request } = await prepareTransactionRequest(
    client,
    {
      account: sourceAccount,
      to: sourceAccount.address,
      value: parseCFX('1'),
    },
  )
  expect(request).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 0n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxFeePerGas": 1000000000n,
      "maxPriorityFeePerGas": 0n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('uses CIP-1559 when optional fees are omitted on a base fee block', async () => {
  await mine(client, { blocks: 5 })
  await mine(client, { blocks: 5 })
  const block = await getBlock.getBlock(client)
  const defaults: Pick<TransactionRequest, 'gasPrice' | 'accessList'> = {}
  const {
    maxFeePerGas,
    maxPriorityFeePerGas,
    nonce: _nonce,
    ...rest
  } = await prepareTransactionRequest(client, {
    ...defaults,
    to: sourceAccount.address,
    value: parseCFX('1'),
  })
  expectTypeOf(rest.type).toEqualTypeOf<'legacy' | 'eip2930' | 'eip1559'>()
  expectTypeOf(rest.gasPrice).toEqualTypeOf<bigint | undefined>()
  expect(maxFeePerGas).toEqual(block.baseFeePerGas! + maxPriorityFeePerGas!)
  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: account', async () => {
  const {
    maxFeePerGas: _maxFeePerGas,
    nonce: _nonce,
    ...rest
  } = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: parseCFX('1'),
  })

  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxPriorityFeePerGas": 0n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: chain', async () => {
  const {
    maxFeePerGas: _maxFeePerGas,
    nonce: _nonce,
    ...rest
  } = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: parseCFX('1'),
  })
  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxPriorityFeePerGas": 0n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: chainId', async () => {
  const {
    maxFeePerGas: _maxFeePerGas,
    nonce: _nonce,
    ...rest
  } = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    chainId: 69,
    value: parseCFX('1'),
  })
  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 69,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxPriorityFeePerGas": 0n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: nonce', async () => {
  const { maxFeePerGas: _maxFeePerGas, ...rest } =
    await prepareTransactionRequest(client, {
      account: sourceAccount,
      to: sourceAccount.address,
      nonce: 5,
      value: parseCFX('1'),
    })
  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxPriorityFeePerGas": 0n,
      "nonce": 5,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: gasPrice', async () => {
  const spy = vi.spyOn(getBlock, 'getBlock')
  try {
    const { nonce: _nonce, ...request } = await prepareTransactionRequest(
      client,
      {
        account: sourceAccount,
        to: sourceAccount.address,
        gasPrice: parseGDrip('10'),
        value: parseCFX('1'),
      },
    )
    expect(spy).not.toHaveBeenCalled()
    expect(request).toMatchInlineSnapshot(`
      {
        "accessList": undefined,
        "account": {
          "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
          "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
          "signMessage": [Function],
          "signTransaction": [Function],
          "signTypedData": [Function],
          "source": "privateKey",
          "type": "local",
        },
        "chainId": 201029,
        "data": undefined,
        "epochHeight": 10n,
        "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "gas": 21000n,
        "gasPrice": 10000000000n,
        "storageLimit": 0n,
        "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "type": "legacy",
        "value": 1000000000000000000n,
      }
    `)
  } finally {
    spy.mockRestore()
  }
})

test('args: gasPrice (on chain w/ block.baseFeePerGas)', async () => {
  const { nonce: _nonce, ...request } = await prepareTransactionRequest(
    client,
    {
      account: sourceAccount,
      to: sourceAccount.address,
      gasPrice: parseGDrip('10'),
      value: parseCFX('1'),
    },
  )
  expect(request).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "gasPrice": 10000000000n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "legacy",
      "value": 1000000000000000000n,
    }
  `)
})

test('args: maxFeePerGas', async () => {
  const { nonce: _nonce, ...rest } = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    maxFeePerGas: parseGDrip('100'),
    value: parseCFX('1'),
  })
  expect(rest).toMatchInlineSnapshot(`
    {
      "accessList": undefined,
      "account": {
        "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
        "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "source": "privateKey",
        "type": "local",
      },
      "chainId": 201029,
      "data": undefined,
      "epochHeight": 10n,
      "from": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "gas": 21000n,
      "maxFeePerGas": 100000000000n,
      "maxPriorityFeePerGas": 0n,
      "storageLimit": 0n,
      "to": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
      "type": "eip1559",
      "value": 1000000000000000000n,
    }
  `)
})

test('walletClient with getChainId resolves numeric chainId', async () => {
  const walletClient = createWalletClient({
    account: sourceAccount,
    transport: custom({
      request: (args) => client.request(args as any),
    }),
  })

  const request = await walletClient.prepareTransactionRequest({
    chain: null,
    to: sourceAccount.address,
    value: parseCFX('1'),
  })

  expect(request.chainId).toBe(201029)
})

test('preserves caller-supplied gas, storageLimit, and respects parameters subset', async () => {
  const withCustomGas = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: parseCFX('1'),
    gas: 50000n,
    storageLimit: 128n,
  })
  expect(withCustomGas.gas).toBe(50000n)
  expect(withCustomGas.storageLimit).toBe(128n)

  const storageOnly = await prepareTransactionRequest(client, {
    account: sourceAccount,
    to: sourceAccount.address,
    value: parseCFX('1'),
    parameters: ['storageLimit'],
  })
  expect(storageOnly.storageLimit).toBe(0n)
  expect((storageOnly as { gas?: bigint }).gas).toBeUndefined()
})

test('preserves caller-supplied gasPrice even when chain fee hook is defined', async () => {
  const estimateFeesPerGas = vi.fn(async () => ({
    gasPrice: parseGDrip('99'),
  }))
  const request = await prepareTransactionRequest(client, {
    account: sourceAccount,
    chain: {
      ...client.chain,
      fees: { estimateFeesPerGas },
    },
    to: sourceAccount.address,
    gasPrice: parseGDrip('10'),
    value: parseCFX('1'),
  })

  expect(request.gasPrice).toBe(parseGDrip('10'))
  expect(estimateFeesPerGas).not.toHaveBeenCalled()
})

test('a fee hook only fills missing CIP-1559 fees', async () => {
  const args = {
    chain: {
      ...client.chain,
      fees: {
        estimateFeesPerGas: async () => ({
          maxFeePerGas: 99n,
          maxPriorityFeePerGas: 1n,
        }),
      },
    },
    type: 'eip1559',
    parameters: ['fees'],
  } as const

  // A non-enumerable cap is still explicit, including a cap of zero.
  const capped = Object.defineProperty({ ...args }, 'maxFeePerGas', {
    value: 0n,
  })
  await expect(prepareTransactionRequest(client, capped)).rejects.toThrow(
    MaxFeePerGasTooLowError,
  )
  await expect(
    prepareTransactionRequest(client, { ...args, maxFeePerGas: 3n }),
  ).resolves.toMatchObject({ maxFeePerGas: 3n, maxPriorityFeePerGas: 1n })
  await expect(
    prepareTransactionRequest(client, { ...args, maxPriorityFeePerGas: 0n }),
  ).resolves.toMatchObject({ maxFeePerGas: 99n, maxPriorityFeePerGas: 0n })
  await expect(
    prepareTransactionRequest(client, { ...args, maxPriorityFeePerGas: 100n }),
  ).rejects.toThrow(TipAboveFeeCapError)
})
