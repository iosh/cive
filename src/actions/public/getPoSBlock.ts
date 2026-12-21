import type { Hash } from 'viem'
import { numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import { BlockNotFoundError } from '../../errors/block.js'
import type { Chain } from '../../types/chain.js'
import type { PoSBlock } from '../../types/pos.js'
import type { RpcPoSBlock } from '../../types/rpc.js'
import { formatPoSBlock } from '../../utils/formatters/pos.js'

export type GetPoSBlockParameters =
  | {
      blockHash?: Hash | undefined
      blockTag?: never | undefined
      blockNumber?: never | undefined
    }
  | {
      blockHash?: never | undefined
      blockTag?: 'earliest' | 'latest_committed' | 'latest_voted' | undefined
      blockNumber?: never | undefined
    }
  | {
      blockHash?: never | undefined
      blockTag?: never | undefined
      blockNumber?: bigint | undefined
    }

export type GetPosBlockReturnType = PoSBlock

export async function getPoSBlock<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    blockHash,
    blockNumber,
    blockTag = 'latest_voted',
  }: GetPoSBlockParameters = {},
): Promise<GetPosBlockReturnType> {
  let block: RpcPoSBlock | null = null

  if (blockHash) {
    block = await client.request({
      method: 'pos_getBlockByHash',
      params: [blockHash],
    })
  } else {
    const _blockNumber =
      typeof blockNumber !== 'undefined' ? numberToHex(blockNumber) : undefined
    block = await client.request({
      method: 'pos_getBlockByNumber',
      params: [_blockNumber || blockTag],
    })
  }
  if (!block) {
    throw new BlockNotFoundError({ blockHash, blockNumber })
  }

  return formatPoSBlock(block)
}
