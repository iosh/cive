import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'

import { toBytes } from 'viem'
import { accounts, getTestAccount } from '../../../test/src/constants.js'

import { mnemonicToAccount } from '../../accounts/mnemonicToAccount.js'
import { createPublicClient } from '../../clients/createPublicClient.js'
import { custom } from '../../clients/transports/custom.js'
import { hashMessage } from '../../utils/index.js'
import { parseSignature } from '../../utils/signature/parseSignature.js'

import { signMessage } from '../wallet/signMessage.js'
import { getBlock } from './getBlock.js'
import { verifyHash } from './verifyHash.js'

const sourceAccount = getTestAccount(accounts[0])
const client = devConflux.getClient({
  account: sourceAccount,
})

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  vi.restoreAllMocks()
  await devConflux.stop()
})

describe('local account', async () => {
  test('hex', async () => {
    const signature = await signMessage(client, {
      account: sourceAccount,
      message: 'hello world',
    })
    expect(
      await verifyHash(client, {
        address: sourceAccount.address,
        hash: hashMessage('hello world'),
        signature,
      }),
    ).toBe(true)
    expect(
      await verifyHash(client, {
        address: sourceAccount.address,
        hash: hashMessage('hello world1'),
        signature,
      }),
    ).toBe(false)
  })

  test('bytes', async () => {
    const signature = await signMessage(client, {
      account: sourceAccount,
      message: 'hello world',
    })

    expect(
      await verifyHash(client, {
        address: sourceAccount.address,
        hash: hashMessage('hello world'),
        signature: toBytes(signature),
      }),
    ).toBe(true)
  })

  test('object', async () => {
    const signature = await signMessage(client, {
      account: sourceAccount,
      message: 'hello world',
    })

    await expect(
      verifyHash(client, {
        address: sourceAccount.address,
        hash: hashMessage('hello world'),
        signature: parseSignature(signature),
      }),
    ).resolves.toBe(true)
  })

  test('distinguishes invalid signatures from unavailable state', async () => {
    const message = 'historical signature'
    const signature = await sourceAccount.signMessage({ message })
    const { hash: blockHash } = await getBlock(client)
    const args = {
      address: sourceAccount.address,
      hash: hashMessage(message),
      signature,
      blockHash,
    }
    expect(await verifyHash(client, args)).toBe(true)
    expect(await verifyHash(client, { ...args, signature: '0xdead' })).toBe(
      false,
    )
    expect(
      await verifyHash(client, { ...args, address: accounts[1].base32Address }),
    ).toBe(false)
    await expect(
      verifyHash(client, { ...args, blockHash: `0x${'ab'.repeat(32)}` }),
    ).rejects.toThrow()
  })

  test('does not recover locally when a state selector was provided', async () => {
    const request = vi.fn()
    const reader = createPublicClient({
      transport: custom({ request }, { retryCount: 0 }),
    })
    const message = 'historical signature'
    const args = {
      address: sourceAccount.address,
      message,
      signature: await sourceAccount.signMessage({ message }),
    }
    await expect(
      reader.verifyMessage({ ...args, requirePivot: false } as never),
    ).rejects.toThrow('requires `blockHash`')
    expect(request).not.toHaveBeenCalled()

    request.mockRejectedValueOnce(
      Object.assign(new Error('State unavailable'), { code: -32016 }),
    )
    await expect(
      reader.verifyMessage({ ...args, epochNumber: 0n }),
    ).rejects.toThrow('State unavailable')

    const verify = () => reader.verifyMessage({ ...args, epochTag: 'earliest' })
    request.mockRejectedValueOnce(
      Object.assign(new Error('Transaction execution failed'), {
        code: -32015,
      }),
    )
    await expect(verify()).rejects.toThrow('Transaction execution failed')
    request.mockRejectedValueOnce(
      Object.assign(new Error('Transaction reverted'), { code: -32015 }),
    )
    await expect(verify()).resolves.toBe(false)
  })

  test('ecdsa recovery', async () => {
    const account = mnemonicToAccount(
      'advance income refuse grain method capable upset coast minor situate such library',
      { networkId: accounts[0].netId },
    )
    const signature = await signMessage(client, {
      account,
      message: 'hello world',
    })
    vi.spyOn(client, 'request').mockRejectedValueOnce(
      new Error('RPC request failed'),
    )

    await expect(
      verifyHash(client, {
        address: account.address,
        hash: hashMessage('hello world'),
        signature,
      }),
    ).resolves.toBe(true)
  })
})
