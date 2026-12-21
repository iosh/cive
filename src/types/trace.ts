import type { Hash, Hex } from 'viem'
import type { Address, HexAddress } from '../accounts/types.js'
import type { EpochNumber, EpochTag } from './block.js'

export type TraceSpace = 'native' | 'evm'

export type TraceActionType =
  | 'call'
  | 'create'
  | 'call_result'
  | 'create_result'
  | 'internal_transfer_action'
  | 'set_auth'
  | 'self_destruct'

export type TraceCallType =
  | 'none'
  | 'call'
  | 'callcode'
  | 'delegatecall'
  | 'staticcall'

export type TraceCreateType = 'none' | 'create' | 'create2'

export type TraceOutcome = 'success' | 'reverted' | 'fail'

export type TraceSetAuthOutcome =
  | 'success'
  | 'invalid_chain_id'
  | 'nonce_overflow'
  | 'account_can_not_set_auth'
  | 'invalid_nonce'
  | 'invalid_signature'

export type TraceCallAction<TQuantity = bigint> = {
  space: TraceSpace
  from: Address
  to: Address
  value: TQuantity
  gas: TQuantity
  input: Hex
  callType: TraceCallType
}

export type TraceCreateAction<TQuantity = bigint> = {
  space: TraceSpace
  from: Address
  value: TQuantity
  gas: TQuantity
  init: Hex
  createType: TraceCreateType
}

export type TraceCallResultAction<TQuantity = bigint> = {
  outcome: TraceOutcome
  gasLeft: TQuantity
  returnData: Hex
}

export type TraceCreateResultAction<TQuantity = bigint> = {
  outcome: TraceOutcome
  addr: Address
  gasLeft: TQuantity
  returnData: Hex
}

export type TraceInternalTransferAction<TQuantity = bigint> = {
  from: Address
  fromPocket: string
  fromSpace: string
  to: Address
  toPocket: string
  toSpace: string
  value: TQuantity
}

export type TraceSetAuthAction<TQuantity = bigint> = {
  space: TraceSpace
  address: Address
  chainId: TQuantity
  nonce: TQuantity
  outcome: TraceSetAuthOutcome
  author: Address | null
}

export type TraceSelfDestructAction<TQuantity = bigint> = {
  space: TraceSpace
  address: Address
  balance: TQuantity
  refundAddress: Address
}

export type TraceAction<TQuantity = bigint> =
  | TraceCallAction<TQuantity>
  | TraceCreateAction<TQuantity>
  | TraceCallResultAction<TQuantity>
  | TraceCreateResultAction<TQuantity>
  | TraceInternalTransferAction<TQuantity>
  | TraceSetAuthAction<TQuantity>
  | TraceSelfDestructAction<TQuantity>

export type Trace<TQuantity = bigint> = (
  | {
      type: 'call'
      action: TraceCallAction<TQuantity>
    }
  | {
      type: 'create'
      action: TraceCreateAction<TQuantity>
    }
  | {
      type: 'call_result'
      action: TraceCallResultAction<TQuantity>
    }
  | {
      type: 'create_result'
      action: TraceCreateResultAction<TQuantity>
    }
  | {
      type: 'internal_transfer_action'
      action: TraceInternalTransferAction<TQuantity>
    }
  | {
      type: 'set_auth'
      action: TraceSetAuthAction<TQuantity>
    }
  | {
      type: 'suicide'
      action: TraceSelfDestructAction<TQuantity>
    }
) & {
  valid: boolean
}

export type LocalizedTrace<TQuantity = bigint> = Trace<TQuantity> & {
  epochHash: Hash
  epochNumber: TQuantity
  blockHash: Hash
  transactionPosition: TQuantity
  transactionHash: Hash
}

export type TransactionTrace<TQuantity = bigint> = {
  transactionHash: Hash
  transactionPosition: TQuantity
  traces: Trace<TQuantity>[]
}

export type TraceBlock<TQuantity = bigint> = {
  blockHash: Hash
  epochHash: Hash
  epochNumber: TQuantity
  transactionTraces: TransactionTrace<TQuantity>[]
}

export type TraceFilter<
  TQuantity = bigint,
  TAddress extends Address | HexAddress = Address | HexAddress,
> = {
  fromEpoch?:
    | EpochNumber<TQuantity>
    | Exclude<EpochTag, 'latest_mined'>
    | undefined
  toEpoch?:
    | EpochNumber<TQuantity>
    | Exclude<EpochTag, 'latest_mined'>
    | undefined
  fromAddress?: TAddress | TAddress[] | undefined
  toAddress?: TAddress | TAddress[] | undefined
  blockHashes?: Hash[] | undefined
  actionTypes?: TraceActionType | TraceActionType[] | undefined
  after?: TQuantity | undefined
  count?: TQuantity | undefined
}

export type EthLocalizedTrace = {
  type: 'call' | 'create' | 'suicide'
  action: Record<string, unknown>
  result: Record<string, unknown> | null
  error?: string | undefined
  traceAddress: number[]
  subtraces: number
  transactionPosition: number
  transactionHash: Hash
  blockNumber: number
  blockHash: Hash
  valid: boolean
}

export type EpochTrace<TQuantity = bigint> = {
  cfxTraces: LocalizedTrace<TQuantity>[]
  ethTraces: EthLocalizedTrace[]
  mirrorAddressMap: Record<HexAddress, Address>
}
