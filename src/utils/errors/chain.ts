import { BaseError } from 'viem'
import type { Chain } from '../../types/chain.js'

export type ChainDoesNotSupportContractErrorType =
  ChainDoesNotSupportContract & {
    name: 'ChainDoesNotSupportContract'
  }
export class ChainDoesNotSupportContract extends BaseError {
  override name = 'ChainDoesNotSupportContract'
  constructor({
    epochNumber,
    chain,
    contract,
  }: {
    epochNumber?: bigint | undefined
    chain: Chain
    contract: { name: string; blockCreated?: number | undefined }
  }) {
    super(
      `Chain "${chain.name}" does not support contract "${contract.name}".`,
      {
        metaMessages: [
          'This could be due to any of the following:',
          ...(typeof epochNumber !== 'undefined' &&
          contract.blockCreated &&
          contract.blockCreated > epochNumber
            ? [
                `- The contract "${contract.name}" was not deployed until block ${contract.blockCreated} (current block ${epochNumber}).`,
              ]
            : [
                `- The chain does not have the contract "${contract.name}" configured.`,
              ]),
        ],
      },
    )
  }
}

export type ChainMismatchErrorType = ChainMismatchError & {
  name: 'ChainMismatchError'
}
export class ChainMismatchError extends BaseError {
  override name = 'ChainMismatchError'

  constructor({
    chain,
    currentChainId,
  }: {
    chain: Chain
    currentChainId: number
  }) {
    super(
      `The current chain of the wallet (id: ${currentChainId}) does not match the target chain for the transaction (id: ${chain.id} – ${chain.name}).`,
      {
        metaMessages: [
          `Current Chain ID:  ${currentChainId}`,
          `Expected Chain ID: ${chain.id} – ${chain.name}`,
        ],
      },
    )
  }
}

export type InvalidChainNameErrorType = InvalidChainNameError & {
  name: 'InvalidChainNameError'
}
export class InvalidChainNameError extends BaseError {
  override name = 'InvalidChainNameError'
  constructor({ chainName }: { chainName?: string | undefined }) {
    super(
      typeof chainName === 'string'
        ? `Chain name "${chainName}" is invalid.should be passed by 'cfx', 'cfxtest' or 'net[n], net1 or net1029 are invalid`
        : 'Chain name is invalid.',
    )
  }
}
