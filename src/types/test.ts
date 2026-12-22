import type { Hash } from 'viem'
import type { Address, HexAddress } from '../accounts/types.js'
import type { Quantity } from './rpc.js'

export type EpochSummary<TQuantity = bigint> = {
  epochNumber: TQuantity
  hash: Hash
}

export type ChainChange<TQuantity = bigint> = {
  commonAncestor: EpochSummary<TQuantity>
  oldHead: EpochSummary<TQuantity>
  newHead: EpochSummary<TQuantity>
  removed: EpochSummary<TQuantity>[]
  added: EpochSummary<TQuantity>[]
}

export type NodeMiningInfo<TQuantity = bigint> =
  | { mode: 'auto' }
  | { mode: 'manual' }
  | {
      mode: 'interval'
      intervalSeconds: TQuantity
      intervalNanoseconds: TQuantity
    }

export type NodeForkInfo<TQuantity = bigint> = {
  networkId: TQuantity
  chainIds: {
    core: TQuantity
    espace: TQuantity
  }
  genesisHash: Hash
  epochNumber: TQuantity
  pivotHash: Hash
  coreBlockNumber: TQuantity
}

export type NodeInfo<TQuantity = bigint, TTimeOffset = bigint> = {
  clientVersion: string
  instanceId: Hash
  networkId: TQuantity
  chainIds: {
    core: TQuantity
    espace: TQuantity
  }
  accounts: {
    core: Address[]
    espace: HexAddress[]
  }
  chain: {
    bestHash: Hash
    epochNumber: TQuantity
    latestState: TQuantity
    latestConfirmed: TQuantity
    latestFinalized: TQuantity
    latestCheckpoint: TQuantity
    coreBlockNumber: TQuantity
    coreBlockCount: TQuantity
    timestamp: TQuantity
    poolTransactions: TQuantity
  }
  fork: NodeForkInfo<TQuantity> | null
  mining: NodeMiningInfo<TQuantity>
  limits: {
    maxTransactions: TQuantity
    maxStateControls: TQuantity
    stateHistoryLimit: TQuantity
  }
  environment: {
    timeOffset: TTimeOffset
    nextBlockTimestamp: TQuantity | null
    blockTimestampInterval: TQuantity | null
    coreAuthor: Address
    blockGasTarget: TQuantity
    difficulty: TQuantity
  }
}

export type NodeMetadata<TQuantity = bigint> = {
  clientVersion: string
  clientSemver: string | null
  clientCommitSha: string | null
  chainId: number
  instanceId: Hash
  latestBlockNumber: TQuantity
  latestBlockHash: Hash
  forkedNetwork: {
    chainId: number
    forkBlockNumber: TQuantity
    forkBlockHash: Hash
  } | null
  snapshots: Record<Quantity, readonly [TQuantity, Hash]>
}
