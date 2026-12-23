import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { createTestClient } from '../../clients/createTestClient.js'
import { publicActions } from '../../clients/decorators/public.js'
import { custom } from '../../clients/transports/custom.js'
import { hexAddressToBase32 } from '../../utils/address/hexAddressToBase32.js'
import { parseCFX } from '../../utils/unit/parseCFX.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { reset } from './reset.js'

const sourceAccount = getTestAccount(accounts[0])
const targetAddress = accounts[1].base32Address
const impersonatedAddress = hexAddressToBase32({
  hexAddress: '0x100000000000000000000000000000000000dead',
  networkId: accounts[0].netId,
})

const testClient = createTestClient({
  chain: devConflux.chain,
  transport: devConflux.clientConfig.transport,
}).extend(publicActions)

const walletClient = devConflux.getClient({ account: sourceAccount })

beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

describe('xcfx testActions (in-process @xcfx/node)', () => {
  test('node info, metadata, local accounts, and sync phase', async () => {
    const [info, metadata, localAddresses, syncPhase] = await Promise.all([
      testClient.getNodeInfo(),
      testClient.getMetadata(),
      testClient.getLocalNodeAddresses(),
      testClient.getCurrentSyncPhase(),
    ])

    expect(info.chainIds.core).toBe(BigInt(devConflux.chain.id))
    expect(info.mining).toEqual({ mode: 'manual' })
    expect(info.accounts.core.length).toBeGreaterThan(0)
    expect(info.fork).toBeNull()

    expect(metadata.chainId).toBe(devConflux.chain.id)
    expect(metadata.latestBlockNumber).toBeTypeOf('bigint')
    expect(metadata.forkedNetwork).toBeNull()

    expect(localAddresses).toContain(accounts[0].base32Address)
    expect(syncPhase).toBe('NormalSyncPhase')
  })

  test('mining controls: mine, automine, interval mining', async () => {
    const id = await testClient.snapshot()
    try {
      expect(await testClient.getAutomine()).toBe(false)
      expect(await testClient.getIntervalMining()).toBeNull()

      const before = await testClient.getEpochNumber({
        epochTag: 'latest_mined',
        cacheTime: 0,
      })
      await testClient.mine({ blocks: 3, interval: 10 })
      const after = await testClient.getEpochNumber({
        epochTag: 'latest_mined',
        cacheTime: 0,
      })
      expect(after - before).toBe(3n)

      await testClient.setAutomine(true)
      expect(await testClient.getAutomine()).toBe(true)

      await testClient.setIntervalMining({ interval: 5 })
      expect(await testClient.getIntervalMining()).toBe(5)
      await testClient.setIntervalMining({ interval: 0 })
      expect(await testClient.getIntervalMining()).toBeNull()
      expect(await testClient.getAutomine()).toBe(false)
    } finally {
      expect(await testClient.revert({ id })).toBe(true)
    }
  })

  test('time controls: increaseTime, setNextBlockTimestamp, blockTimestampInterval', async () => {
    const id = await testClient.snapshot()
    try {
      const offset = await testClient.increaseTime({ seconds: 120 })
      expect(offset).toBeTypeOf('number')

      const latest = await testClient.getBlock({ epochTag: 'latest_mined' })
      const targetTs = latest.timestamp + 3600n
      await testClient.setNextBlockTimestamp({ timestamp: targetTs })
      await testClient.mine({ blocks: 1 })
      const nextBlock = await testClient.getBlock({ epochTag: 'latest_mined' })
      expect(nextBlock.timestamp).toBe(targetTs)

      await testClient.setBlockTimestampInterval({ interval: 15 })
      await testClient.mine({ blocks: 1 })
      const stepped = await testClient.getBlock({ epochTag: 'latest_mined' })
      expect(stepped.timestamp).toBe(targetTs + 15n)

      expect(await testClient.removeBlockTimestampInterval()).toBe(true)
      expect(await testClient.removeBlockTimestampInterval()).toBe(false)
    } finally {
      expect(await testClient.revert({ id })).toBe(true)
    }
  })

  test('state overrides & impersonation: setBalance, addBalance, setNonce, setCoinbase, impersonate, sendUnsignedTransaction', async () => {
    const id = await testClient.snapshot()
    try {
      await testClient.setBalance({
        address: impersonatedAddress,
        value: parseCFX('50'),
      })
      await testClient.addBalance({
        address: impersonatedAddress,
        value: parseCFX('10'),
      })
      await testClient.setNonce({
        address: impersonatedAddress,
        nonce: 7,
      })
      await testClient.setCoinbase({ address: targetAddress })
      await testClient.mine({ blocks: 5 })

      expect(
        await testClient.getBalance({ address: impersonatedAddress }),
      ).toBe(parseCFX('60'))
      expect(
        await testClient.getNextNonce({
          address: impersonatedAddress,
          epochTag: 'latest_state',
        }),
      ).toBe(7)

      const head = await testClient.getBlock({ epochTag: 'latest_mined' })
      expect(head.miner).toBe(targetAddress)

      await testClient.impersonateAccount({ address: impersonatedAddress })
      const txHash = await testClient.sendUnsignedTransaction({
        from: impersonatedAddress,
        to: targetAddress,
        value: parseCFX('1'),
        type: 'eip1559',
      })
      expect(txHash).toMatch(/^0x[0-9a-f]{64}$/)
      await testClient.mine({ blocks: 5 })
      const tx = await testClient.getTransaction({ hash: txHash })
      expect(tx.type).toBe('eip1559')
      const receipt = await testClient.getTransactionReceipt({ hash: txHash })
      expect(receipt.outcomeStatus).toBe('success')

      await testClient.stopImpersonatingAccount({
        address: impersonatedAddress,
      })
      await testClient.setAutoImpersonate(true)
      await testClient.setAutoImpersonate(false)
    } finally {
      expect(await testClient.revert({ id })).toBe(true)
    }
  })

  test('txpool controls: dropTransaction, removePoolTransactions, dropAllTransactions, clearTxpool', async () => {
    const id = await testClient.snapshot()
    try {
      const tx1 = await sendTransaction(walletClient, {
        to: targetAddress,
        value: parseCFX('1'),
      })
      expect(await testClient.dropTransaction({ hash: tx1 })).toBe(tx1)
      expect(await testClient.dropTransaction({ hash: tx1 })).toBeNull()

      await sendTransaction(walletClient, {
        to: targetAddress,
        value: parseCFX('1'),
      })
      await testClient.removePoolTransactions({
        address: sourceAccount.address,
      })
      expect((await testClient.getTxPoolStatus()).unexecuted).toBe(0n)

      await sendTransaction(walletClient, {
        to: targetAddress,
        value: parseCFX('1'),
      })
      await testClient.dropAllTransactions()
      expect((await testClient.getTxPoolStatus()).unexecuted).toBe(0n)

      await sendTransaction(walletClient, {
        to: targetAddress,
        value: parseCFX('1'),
      })
      await testClient.clearTxpool()
      expect((await testClient.getTxPoolStatus()).unexecuted).toBe(0n)
    } finally {
      expect(await testClient.revert({ id })).toBe(true)
    }
  })

  test('reorg & tree-graph controls: rollback, reorg, createBlock, setPivot, mineWithReferees, reset', async () => {
    const id = await testClient.snapshot()
    try {
      await testClient.mine({ blocks: 4 })
      const heightBefore = await testClient.getEpochNumber({
        epochTag: 'latest_mined',
        cacheTime: 0,
      })
      await testClient.rollback({ depth: 2 })
      expect(
        await testClient.getEpochNumber({
          epochTag: 'latest_mined',
          cacheTime: 0,
        }),
      ).toBe(heightBefore - 2n)

      const headBeforeReorg = await testClient.getBestBlockHash()
      await testClient.reorg({
        depth: 1,
        transactions: [
          {
            block: 0,
            transaction: {
              from: sourceAccount.address,
              to: targetAddress,
              value: parseCFX('1'),
            },
          },
        ],
      })
      const headAfterReorg = await testClient.getBestBlockHash()
      expect(headAfterReorg).not.toBe(headBeforeReorg)

      const branchHash = await testClient.createBlock({
        parent: headAfterReorg,
      })
      expect(branchHash).toMatch(/^0x[0-9a-f]{64}$/)

      const change = await testClient.setPivot({ hash: branchHash })
      expect(change.newHead.hash).toBe(branchHash)
      expect(change.newHead.epochNumber).toBeTypeOf('bigint')

      const refereeHash = await testClient.createBlock({
        parent: headAfterReorg,
        timestamp:
          (await testClient.getBlock({ epochTag: 'latest_mined' })).timestamp +
          1n,
      })
      const minedWithRef = await testClient.mineWithReferees({
        referees: [refereeHash],
      })
      expect(minedWithRef).toMatch(/^0x[0-9a-f]{64}$/)

      await testClient.reset()
      expect(
        await testClient.getEpochNumber({
          epochTag: 'latest_mined',
          cacheTime: 0,
        }),
      ).toBe(0n)
    } finally {
      await testClient.revert({ id })
    }
  })

  test('reset formats dynamic forking options', async () => {
    const request = vi.fn(async (_args: unknown) => null)
    const mockClient = createTestClient({
      transport: custom({ request: (args) => request(args) }),
    })

    await reset(mockClient, {
      forking: {
        coreUrl: 'https://main.confluxrpc.com',
        espaceUrl: 'https://evm.confluxrpc.com',
        epochNumber: 100n,
      },
    })
    expect(request).toHaveBeenCalledWith({
      method: 'xcfx_reset',
      params: [
        {
          forking: {
            coreUrl: 'https://main.confluxrpc.com',
            espaceUrl: 'https://evm.confluxrpc.com',
            epochNumber: '0x64',
          },
        },
      ],
    })
  })
})
