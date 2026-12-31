import { afterAll, beforeAll, expect, expectTypeOf, test, vi } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '~test/src/constants.js'
import { Test20 } from '~test/src/contracts/Test20.js'
import { deployMulticall3, deployTest20 } from '~test/src/utils.js'
import type { Address } from '../../accounts/types.js'
import { createClient } from '../../clients/createClient.js'
import { custom } from '../../clients/transports/custom.js'
import type { Hash } from '../../types/misc.js'
import { getContract } from '../getContract.js'
import { createBlock } from '../test/createBlock.js'
import { mine } from '../test/mine.js'
import { mineWithReferees } from '../test/mineWithReferees.js'
import { writeContract } from '../wallet/writeContract.js'
import { getBlock } from './getBlock.js'
import { getEpochReceipts } from './getEpochReceipts.js'
import { type MulticallParameters, multicall } from './multicall.js'
import * as readContract from './readContract.js'

const sourceAccount = getTestAccount(accounts[0])
const client = devConflux.getClient({ account: sourceAccount })

let test20: { contractCreated: Address | null }
let test20Other: { contractCreated: Address | null }
let beforeMulticall: Hash
beforeAll(async () => {
  await devConflux.start()
  test20 = await deployTest20(client)
  beforeMulticall = (await getBlock(client)).hash
  const { contractCreated } = await deployMulticall3(client)
  const block = await getBlock(client)
  client.chain.contracts = {
    multicall3: {
      address: contractCreated!,
      epochCreated: Number(block.epochNumber),
    },
  }
  await mine(client, { blocks: 10 })
  test20Other = await deployTest20(client)
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  const spy = vi.spyOn(readContract, 'readContract')

  const block = await getBlock(client)

  expect(
    await multicall(client, {
      epochNumber: block.epochNumber,
      contracts: [
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
      ],
    }),
  ).toMatchInlineSnapshot(`
    [
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
    ]
  `)
  expect(spy).toHaveBeenCalledOnce()
})

test('args: allowFailure', async () => {
  const block = await getBlock(client)
  expect(
    await multicall(client, {
      epochNumber: block.epochNumber,
      contracts: [
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
      ],
    }),
  ).toMatchInlineSnapshot(`
    [
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
    ]
  `)
})

test('args: batchSize', async () => {
  const block = await getBlock(client)
  expect(
    await multicall(client, {
      batchSize: 30,
      epochNumber: block.epochNumber,
      contracts: [
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'name',
          address: test20.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'symbol',
          address: test20Other.contractCreated!,
        },
        {
          abi: Test20.abi,
          functionName: 'totalSupply',
          address: test20.contractCreated!,
        },
      ],
    }),
  ).toMatchInlineSnapshot(`
    [
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
      {
        "result": "Test20",
        "status": "success",
      },
      {
        "result": "TEST",
        "status": "success",
      },
      {
        "result": 0n,
        "status": "success",
      },
    ]
  `)
})

test('reads by hash before Multicall3 was deployed with auto batching enabled', async () => {
  const reader = devConflux.getClient({ batch: { multicall: true } })
  const token = getContract({
    abi: Test20.abi,
    address: test20.contractCreated!,
    client: reader,
  })
  const request = vi.spyOn(reader, 'request')
  expect(await token.read.name({ blockHash: beforeMulticall })).toBe('Test20')
  expect(request).toHaveBeenCalledExactlyOnceWith({
    method: 'cfx_call',
    params: [
      { to: test20.contractCreated, data: '0x06fdde03' },
      { blockHash: beforeMulticall },
    ],
  })
})

test('rejects misplaced and conflicting selectors before issuing any calls', async () => {
  const reader = devConflux.getClient()
  const request = vi.spyOn(reader, 'request')
  const read = {
    address: test20.contractCreated!,
    abi: Test20.abi,
    functionName: 'totalSupply',
    blockHash: beforeMulticall,
  } as const
  const contracts = [read] as const
  expectTypeOf(contracts).not.toExtend<
    MulticallParameters<typeof contracts>['contracts']
  >()
  await expect(multicall(reader, { contracts } as never)).rejects.toThrow(
    'contracts[0]',
  )
  await expect(
    multicall(reader, {
      contracts: [],
      blockHash: beforeMulticall,
      epochNumber: 0n,
    } as never),
  ).rejects.toThrow('Only one')
  expect(request).not.toHaveBeenCalled()
})

test('reads the complete epoch and forwards only batch-level options to each chunk', async () => {
  const address = (await deployTest20(client)).contractCreated!
  const parent = await getBlock(client, { epochTag: 'latest_mined' })
  await mine(client)
  const previous = await getBlock(client, { epochTag: 'latest_mined' })
  const referee = await createBlock(client, {
    parent: parent.hash,
    timestamp: previous.timestamp + 1n,
  })
  await writeContract(client, {
    abi: Test20.abi,
    address,
    functionName: 'mint',
    args: [sourceAccount.address, 17n],
  })
  const pivot = await mineWithReferees(client, { referees: [referee] })
  await mine(client, { blocks: 5 })

  const reader = devConflux.getClient({ batch: { multicall: true } })
  const token = getContract({ client: reader, abi: Test20.abi, address })
  const request = vi.spyOn(reader, 'request')
  const selector = { blockHash: referee, requirePivot: false }
  const results = await Promise.allSettled([
    token.read.totalSupply({ blockHash: previous.hash }),
    token.read.totalSupply({ blockHash: pivot }),
    token.read.totalSupply(selector),
    token.read.totalSupply({ blockHash: referee }),
  ])
  expect(results).toMatchObject([
    { status: 'fulfilled', value: 0n },
    { status: 'fulfilled', value: 17n },
    { status: 'fulfilled', value: 17n },
    { status: 'rejected' },
  ])
  expectTypeOf({ ...selector, epochNumber: 0n }).not.toExtend<
    Parameters<typeof token.read.totalSupply>[0]
  >()

  const receipts = await getEpochReceipts(reader, selector)
  expect(receipts?.map((block) => block.length)).toEqual([0, 1])
  const options = { ...selector, account: sourceAccount.address, gas: 1n }
  request.mockClear()
  expect(
    await multicall(reader, {
      ...options,
      allowFailure: false,
      batchSize: 4,
      storageLimit: 32n,
      contracts: [
        { abi: Test20.abi, address, functionName: 'totalSupply' },
        { abi: Test20.abi, address, functionName: 'name' },
      ],
    }),
  ).toEqual([17n, 'Test20'])
  const aggregate = {
    method: 'cfx_call',
    params: [
      {
        to: reader.chain.contracts!.multicall3!.address,
        data: expect.any(String),
        storageLimit: '0x20',
      },
      selector,
    ],
  }
  expect(request.mock.calls).toEqual([[aggregate], [aggregate]])
})

test('works without client.chain when multicallAddress is provided', async () => {
  const chainlessClient = createClient({
    transport: custom({
      request: (args) => client.request(args as any),
    }),
  })

  const results = await multicall(chainlessClient, {
    multicallAddress: client.chain.contracts!.multicall3!.address,
    contracts: [
      {
        abi: Test20.abi,
        functionName: 'name',
        address: test20.contractCreated!,
      },
      {
        abi: Test20.abi,
        functionName: 'symbol',
        address: test20Other.contractCreated!,
      },
    ],
  })

  expect(results).toEqual([
    { status: 'success', result: 'Test20' },
    { status: 'success', result: 'TEST' },
  ])
})
