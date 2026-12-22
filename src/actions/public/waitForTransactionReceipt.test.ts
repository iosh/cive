import { WaitForTransactionReceiptTimeoutError } from 'viem'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { accounts, getTestAccount } from '../../../test/src/constants.js'
import { parseCFX, parseGDrip } from '../../utils/index.js'
import { wait } from '../../utils/wait.js'
import { mine } from '../test/mine.js'
import { sendTransaction } from '../wallet/sendTransaction.js'
import { getNextNonce } from './getNextNonce.js'
import { waitForTransactionReceipt } from './waitForTransactionReceipt.js'

const client = devConflux.getClient({
  account: getTestAccount(accounts[0]),
  pollingInterval: 10,
})
const sourceAccount = accounts[0]
const targetAccount = accounts[1]

beforeAll(async () => {
  await devConflux.start()
  await mine(client, { blocks: 10 })
})

afterAll(async () => {
  await devConflux.stop()
})

test('waits for transaction (send -> wait -> mine)', async () => {
  const hash = await sendTransaction(client, {
    to: targetAccount.base32Address,
    value: parseCFX('1'),
  })

  const [{ outcomeStatus }] = await Promise.all([
    waitForTransactionReceipt(client, {
      hash,
      retryCount: 30,
    }),
    (async () => {
      await wait(25)
      await mine(client, { blocks: 5 })
    })(),
  ])
  expect(outcomeStatus).toBe('success')
})

test('waits for transaction (send -> mine -> wait)', async () => {
  const hash = await sendTransaction(client, {
    to: targetAccount.base32Address,
    value: parseCFX('1'),
  })
  await mine(client, { blocks: 5 })
  const { outcomeStatus } = await waitForTransactionReceipt(client, {
    hash,
  })
  expect(outcomeStatus).toBe('success')
})

test('waits for transaction (multiple waterfall)', async () => {
  const hash = await sendTransaction(client, {
    to: targetAccount.base32Address,
    value: parseCFX('1'),
  })

  const [receipt_1] = await Promise.all([
    waitForTransactionReceipt(client, { hash }),
    (async () => {
      await wait(25)
      await mine(client, { blocks: 5 })
    })(),
  ])
  const receipt_2 = await waitForTransactionReceipt(client, { hash })
  const receipt_3 = await waitForTransactionReceipt(client, { hash })
  const receipt_4 = await waitForTransactionReceipt(client, { hash })

  expect(receipt_1).toEqual(receipt_2)
  expect(receipt_2).toEqual(receipt_3)
  expect(receipt_3).toEqual(receipt_4)
})

test('waits for transaction (multiple parallel)', async () => {
  const hash = await sendTransaction(client, {
    to: targetAccount.base32Address,
    value: parseCFX('1'),
  })

  const [receipt_1, receipt_2, receipt_3, receipt_4] = await Promise.all([
    waitForTransactionReceipt(client, { hash }),
    waitForTransactionReceipt(client, { hash }),
    waitForTransactionReceipt(client, { hash }),
    waitForTransactionReceipt(client, { hash }),
    (async () => {
      await wait(25)
      await mine(client, { blocks: 5 })
    })(),
  ])

  expect(receipt_1).toEqual(receipt_2)
  expect(receipt_2).toEqual(receipt_3)
  expect(receipt_3).toEqual(receipt_4)
})

describe('replaced transactions', () => {
  test('repriced', async () => {
    const nonce = await getNextNonce(client, {
      address: sourceAccount.base32Address,
    })

    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
      maxFeePerGas: parseGDrip('10'),
      nonce,
    })

    let replacement: any
    const [receipt] = await Promise.all([
      waitForTransactionReceipt(client, {
        hash,
        onReplaced: (replacement_) => (replacement = replacement_),
        retryCount: 15,
      }),
      (async () => {
        await wait(25)

        // speed up
        await sendTransaction(client, {
          to: targetAccount.base32Address,
          value: parseCFX('1'),
          nonce,
          maxFeePerGas: parseGDrip('20'),
        })
        await mine(client, { blocks: 5 })
      })(),
    ])

    expect(receipt !== null).toBeTruthy()
    expect(replacement.reason).toBe('repriced')
    expect(replacement.replacedTransaction).toBeDefined()
    expect(replacement.transaction).toBeDefined()
    expect(replacement.transactionReceipt).toBeDefined()
  })

  test('repriced (skipped blocks)', async () => {
    const nonce = await getNextNonce(client, {
      address: sourceAccount.base32Address,
    })
    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
      maxFeePerGas: parseGDrip('10'),
      nonce,
    })

    const [receipt] = await Promise.all([
      waitForTransactionReceipt(client, {
        hash,
        retryCount: 25,
      }),
      (async () => {
        await wait(25)

        // speed up
        await sendTransaction(client, {
          to: targetAccount.base32Address,
          value: parseCFX('1'),
          maxFeePerGas: parseGDrip('20'),
          nonce,
        })
        await mine(client, { blocks: 5 })
      })(),
    ])

    expect(receipt !== null).toBeTruthy()
  })

  test('cancelled', async () => {
    const nonce = await getNextNonce(client, {
      address: sourceAccount.base32Address,
    })
    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
      maxFeePerGas: parseGDrip('10'),
      nonce,
    })

    let replacement: any
    const [receipt] = await Promise.all([
      waitForTransactionReceipt(client, {
        hash,
        onReplaced: (replacement_) => (replacement = replacement_),
        retryCount: 15,
      }),
      (async () => {
        await wait(25)

        // replace with different value
        await sendTransaction(client, {
          to: targetAccount.base32Address,
          value: parseCFX('2'),
          maxFeePerGas: parseGDrip('20'),
          nonce,
        })
        await mine(client, { blocks: 5 })
      })(),
    ])

    expect(receipt !== null).toBeTruthy()
    expect(replacement.reason).toBe('replaced')
    expect(replacement.replacedTransaction).toBeDefined()
    expect(replacement.transaction).toBeDefined()
    expect(replacement.transactionReceipt).toBeDefined()
  })
})

describe('args: confirmations', () => {
  test('waits for confirmations', async () => {
    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
      maxFeePerGas: parseGDrip('10'),
    })

    const [receipt] = await Promise.all([
      waitForTransactionReceipt(client, {
        hash,
        confirmations: 3,
        retryCount: 15,
      }),
      (async () => {
        await wait(25)
        await mine(client, { blocks: 8 })
      })(),
    ])

    expect(receipt !== null).toBeTruthy()
  })

  test('waits for confirmations (replaced)', async () => {
    const nonce = await getNextNonce(client, {
      address: sourceAccount.base32Address,
    })

    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
      maxFeePerGas: parseGDrip('10'),
      nonce,
    })

    const [receipt] = await Promise.all([
      waitForTransactionReceipt(client, {
        confirmations: 3,
        hash,
        retryCount: 20,
      }),
      (async () => {
        await wait(25)

        // speed up
        await sendTransaction(client, {
          to: targetAccount.base32Address,
          value: parseCFX('1'),
          nonce,
          maxFeePerGas: parseGDrip('20'),
        })
        await mine(client, { blocks: 5 })
        await wait(25)
        await mine(client, { blocks: 3 })
      })(),
    ])

    expect(receipt !== null).toBeTruthy()
  })

  test('args: timeout', async () => {
    const hash = await sendTransaction(client, {
      to: targetAccount.base32Address,
      value: parseCFX('1'),
    })
    await expect(() =>
      waitForTransactionReceipt(client, {
        hash,
        timeout: 50,
      }),
    ).rejects.toThrowError(WaitForTransactionReceiptTimeoutError)
  })
})
