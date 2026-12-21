import { BaseError, type Hash } from 'viem'

export type BlockNotFoundErrorType = BlockNotFoundError & {
  name: 'BlockNotFoundError'
}
export class BlockNotFoundError extends BaseError {
  override name = 'BlockNotFoundError'
  constructor({
    blockHash,
    epochNumber,
    blockNumber,
  }: {
    blockHash?: Hash | undefined
    epochNumber?: bigint | undefined
    blockNumber?: bigint | undefined
  }) {
    let identifier = 'Block'
    if (blockHash) identifier = `Block at hash "${blockHash}"`
    if (typeof blockNumber !== 'undefined')
      identifier = `Block at number "${blockNumber}"`
    if (typeof epochNumber !== 'undefined')
      identifier = `Epoch at number "${epochNumber}"`
    super(`${identifier} could not be found.`)
  }
}
