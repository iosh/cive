import { ChainNotFoundError, type ChainNotFoundErrorType } from 'viem'
import type { ErrorType } from '../../errors/utils.js'
import type { Chain } from '../../types/chain.js'
import {
  ChainMismatchError,
  type ChainMismatchErrorType,
} from '../errors/chain.js'

export type AssertCurrentChainParameters = {
  chain?: Chain | undefined
  currentChainId: number
}

export type AssertCurrentChainErrorType =
  | ChainNotFoundErrorType
  | ChainMismatchErrorType
  | ErrorType

export function assertCurrentChain({
  chain,
  currentChainId,
}: AssertCurrentChainParameters): void {
  if (!chain) throw new ChainNotFoundError()
  if (currentChainId !== chain.id)
    throw new ChainMismatchError({ chain, currentChainId })
}
