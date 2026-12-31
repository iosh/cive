import { BaseError, numberToHex } from 'viem'
import type { BlockHashOrEpochNumber, EpochTag } from '../../../types/block.js'

export function getEpochSelector<TEpochTag extends EpochTag>({
  blockHash,
  epochNumber,
  epochTag,
  requirePivot,
}: BlockHashOrEpochNumber<TEpochTag>) {
  const selectors = [blockHash, epochNumber, epochTag]
  if (selectors.filter((value) => value !== undefined).length > 1)
    throw new BaseError(
      'Only one of `blockHash`, `epochNumber` and `epochTag` may be provided.',
    )
  if (blockHash !== undefined)
    return requirePivot === undefined
      ? { blockHash }
      : { blockHash, requirePivot }
  if (requirePivot !== undefined)
    throw new BaseError('`requirePivot` requires `blockHash`.')
  if (epochNumber !== undefined) return { epochNumber }
  if (epochTag !== undefined) return { epochTag }
  return undefined
}

export function formatEpochParameter<TEpochTag extends EpochTag>(
  parameters: BlockHashOrEpochNumber<TEpochTag>,
) {
  const selector = getEpochSelector(parameters)
  if (selector?.blockHash !== undefined) return selector
  if (selector?.epochNumber !== undefined)
    return numberToHex(selector.epochNumber)
  return selector?.epochTag ?? 'latest_state'
}
