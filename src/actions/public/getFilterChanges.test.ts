import { parseUnits } from 'viem'
import {
  afterAll,
  assertType,
  beforeAll,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  test,
} from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '../../../test/src/constants.js'
import { Test20 } from '../../../test/src/contracts/Test20.js'
import { deployTest20 } from '../../../test/src/utils.js'
import type { Address } from '../../accounts/types.js'
import { createClient } from '../../clients/createClient.js'
import type { FilterRevert } from '../../types/filter.js'
import type { Log } from '../../types/log.js'
import type { Hash } from '../../types/misc.js'
import { parseCFX } from '../../utils/unit/parseCFX.js'
import { mine } from '../test/mine.js'
import { reorg } from '../test/reorg.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { writeContract } from '../wallet/writeContract.js'
import { createBlockFilter } from './createBlockFilter.js'
import { createContractEventFilter } from './createContractEventFilter.js'
import { createEventFilter } from './createEventFilter.js'
import { createPendingTransactionFilter } from './createPendingTransactionFilter.js'
import { getBlock } from './getBlock.js'
import { getFilterChanges } from './getFilterChanges.js'
const sourceAccount = getTestAccount(accounts[0])
const client = devConflux.getClient({ account: sourceAccount })
const isLog = <T extends object>(item: T | FilterRevert): item is T =>
  !('revertTo' in item)
let Test20Address: Address
beforeAll(async () => {
  await devConflux.start()
  const { contractCreated } = await deployTest20(client)
  Test20Address = contractCreated!
  await writeContract(client, {
    address: Test20Address!,
    abi: Test20.abi,
    functionName: 'mint',
    args: [sourceAccount.address, parseUnits('1000', 18)],
  })
  await mine(client)
  await mine(client, { blocks: 10 })
})

afterAll(async () => {
  await devConflux.stop()
})
beforeEach(async () => await mine(client, { blocks: 5 }))

const event = {
  default: {
    inputs: [
      {
        indexed: true,
        name: 'from',
        type: 'address',
      },
      {
        indexed: true,
        name: 'to',
        type: 'address',
      },
      {
        indexed: false,
        name: 'value',
        type: 'uint256',
      },
    ],
    name: 'Transfer',
    type: 'event',
  },
  approve: {
    type: 'event',
    name: 'Approval',
    inputs: [
      {
        indexed: true,
        name: 'owner',
        type: 'address',
      },
      {
        indexed: true,
        name: 'spender',
        type: 'address',
      },
      {
        indexed: false,
        name: 'value',
        type: 'uint256',
      },
    ],
  },
  invalid: {
    inputs: [
      {
        indexed: true,
        name: 'from',
        type: 'address',
      },
      {
        indexed: false,
        name: 'to',
        type: 'address',
      },
      {
        indexed: false,
        name: 'value',
        type: 'uint256',
      },
    ],
    name: 'Transfer',
    type: 'event',
  },
  unnamed: {
    inputs: [
      {
        indexed: true,
        type: 'address',
      },
      {
        indexed: true,
        type: 'address',
      },
      {
        indexed: false,
        type: 'uint256',
      },
    ],
    name: 'Transfer',
    type: 'event',
  },
} as const

test('default', async () => {
  const filter = await createPendingTransactionFilter(client)
  expect(await getFilterChanges(client, { filter })).toMatchInlineSnapshot('[]')
})

test('pending txns', async () => {
  const filter = await createPendingTransactionFilter(client)

  await sendTransaction(client, {
    account: sourceAccount,
    to: accounts[1].base32Address,
    value: parseCFX('1'),
  })

  await sendTransaction(client, {
    account: sourceAccount,
    to: accounts[1].base32Address,
    value: parseCFX('1'),
  })
  let hashes = await getFilterChanges(client, { filter })

  assertType<Hash[]>(hashes)
  expect(hashes.length).toBe(2)

  await mine(client, { blocks: 5 })

  hashes = await getFilterChanges(client, { filter })
  expect(hashes.length).toBe(0)

  await sendTransaction(client, {
    account: sourceAccount,
    to: accounts[1].base32Address,
    value: parseCFX('1'),
  })

  hashes = await getFilterChanges(client, { filter })
  expect(hashes.length).toBe(1)
})

test('new blocks', async () => {
  const filter = await createBlockFilter(client)

  await mine(client, { blocks: 2 })

  let hashes = await getFilterChanges(client, { filter })
  assertType<Hash[]>(hashes)
  expect(hashes.length).toBe(2)

  hashes = await getFilterChanges(client, { filter })
  expect(hashes.length).toBe(0)

  await mine(client, { blocks: 1 })

  hashes = await getFilterChanges(client, { filter })
  expect(hashes.length).toBe(1)
})

describe('contract events', () => {
  test('no args', async () => {
    const filter = await createContractEventFilter(client, {
      abi: Test20.abi,
    })

    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'approve',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })

    const changes = await getFilterChanges(client, {
      filter,
    })
    assertType<
      (
        | Log<bigint, number, undefined, false, typeof Test20.abi>
        | FilterRevert
      )[]
    >(changes)
    const logs = changes.filter(isLog)
    expect(logs.length).toBe(3)

    expect(logs[0].eventName).toEqual('Transfer')

    expect(logs[1].eventName).toEqual('Transfer')

    expect(logs[2].eventName).toEqual('Approval')
  })

  test('args: fromBlock/toBlock', async () => {
    const block = await getBlock(client)
    const filter = await createContractEventFilter(client, {
      abi: Test20.abi,
      eventName: 'Transfer',
      fromBlock: block.blockNumber,
      toBlock: block.blockNumber + 10n,
    })
    for (let i = 0; i < 50; i++) {
      await writeContract(client, {
        address: Test20Address!,
        abi: Test20.abi,
        functionName: 'transfer',
        args: [accounts[1].base32Address, parseUnits('1', 18)],
      })
    }
    await mine(client, { blocks: 5 })

    const logs = await getFilterChanges(client, { filter })

    assertType<
      (
        | Log<bigint, number, undefined, false, typeof Test20.abi, 'Transfer'>
        | FilterRevert
      )[]
    >(logs)
    expect(logs.length).toBe(50)
  })
})

describe('events', () => {
  test('no args', async () => {
    const filter = await createEventFilter(client)
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })
    let logs = await getFilterChanges(client, { filter })
    assertType<(Log | FilterRevert)[]>(logs)
    expect(logs.length).toBe(2)
    logs = await getFilterChanges(client, { filter })
    expect(logs.length).toBe(0)
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })
    logs = await getFilterChanges(client, { filter })
    expect(logs.length).toBe(1)
  })

  test('args: event', async () => {
    const filter = await createEventFilter(client, {
      event: event.default,
    })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })

    let changes = await getFilterChanges(client, { filter })

    expectTypeOf(changes).toEqualTypeOf<
      (Log<bigint, number, typeof event.default> | FilterRevert)[]
    >()
    const logs = changes.filter(isLog)
    expectTypeOf(logs[0].eventName).toEqualTypeOf<'Transfer'>()

    expect(logs.length).toBe(2)
    expect(logs[0].eventName).toEqual('Transfer')
    expect(logs[1].eventName).toEqual('Transfer')

    changes = await getFilterChanges(client, { filter })
    expect(changes.length).toBe(0)

    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })

    changes = await getFilterChanges(client, { filter })
    const nextLogs = changes.filter(isLog)
    expect(nextLogs.length).toBe(1)
    expect(nextLogs[0].eventName).toEqual('Transfer')
  })

  test('decodes logs after revertTo without client.chain', async () => {
    const chainlessClient = createClient({
      transport: devConflux.clientConfig.transport,
    })
    const rawFilter = await createEventFilter(client)
    const contractFilter = await createContractEventFilter(chainlessClient, {
      abi: Test20.abi,
      eventName: 'Transfer',
    })

    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 6 })

    const initialRaw = await getFilterChanges(client, { filter: rawFilter })
    const initialContract = await getFilterChanges(chainlessClient, {
      filter: contractFilter,
    })
    expect(initialRaw.length).toBe(1)
    expect(initialContract.length).toBe(1)

    await reorg(client, { depth: 7 })
    await writeContract(client, {
      address: Test20Address!,
      abi: Test20.abi,
      functionName: 'transfer',
      args: [accounts[1].base32Address, parseUnits('1', 18)],
    })
    await mine(client, { blocks: 5 })

    const rawAfterReorg = await getFilterChanges(client, { filter: rawFilter })
    const contractAfterReorg = await getFilterChanges(chainlessClient, {
      filter: contractFilter,
    })

    expect(rawAfterReorg.length).toBeGreaterThanOrEqual(2)
    expect(contractAfterReorg.length).toBe(rawAfterReorg.length)
    expect('revertTo' in rawAfterReorg[0]).toBe(true)
    expect('revertTo' in contractAfterReorg[0]).toBe(true)
    if ('revertTo' in rawAfterReorg[0] && 'revertTo' in contractAfterReorg[0]) {
      expect(typeof rawAfterReorg[0].revertTo).toBe('bigint')
      expect(contractAfterReorg[0].revertTo).toBe(rawAfterReorg[0].revertTo)
    }
    const decodedAfterReorg = contractAfterReorg.slice(1).filter(isLog)
    expect(decodedAfterReorg.length).toBe(contractAfterReorg.length - 1)
    for (const log of decodedAfterReorg) {
      expect(log.eventName).toBe('Transfer')
      expect(log.args).toMatchObject({ to: accounts[1].base32Address })
    }
  })
})
