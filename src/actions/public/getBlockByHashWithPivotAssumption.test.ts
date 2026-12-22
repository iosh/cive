import { afterAll, beforeAll, expect, test } from 'vitest'
import { devConflux } from '~test/src/conflux/client.js'
import { mine } from '../test/mine.js'
import { getBestBlockHash } from './getBestBlockHash.js'
import { getBlock } from './getBlock.js'
import { getBlockByHashWithPivotAssumption } from './getBlockByHashWithPivotAssumption.js'

const client = devConflux.getClient()
beforeAll(async () => {
  await devConflux.start()
})

afterAll(async () => {
  await devConflux.stop()
})

test('default', async () => {
  await mine(client, { blocks: 11 })
  const blockHash = await getBestBlockHash(client)
  const block = await getBlock(client, { blockHash })

  const result = await getBlockByHashWithPivotAssumption(client, {
    blockHash,
    assumedPivotHash: blockHash,
    epochNumber: block.epochNumber,
  })
  expect(result.hash).toBe(blockHash)
  expect(Object.keys(result)).toMatchInlineSnapshot(`
    [
      "adaptive",
      "baseFeePerGas",
      "blame",
      "blockNumber",
      "custom",
      "deferredLogsBloomHash",
      "deferredReceiptsRoot",
      "deferredStateRoot",
      "difficulty",
      "epochNumber",
      "gasLimit",
      "gasUsed",
      "hash",
      "height",
      "miner",
      "nonce",
      "parentHash",
      "posReference",
      "powQuality",
      "refereeHashes",
      "size",
      "timestamp",
      "transactions",
      "transactionsRoot",
    ]
  `)
})
