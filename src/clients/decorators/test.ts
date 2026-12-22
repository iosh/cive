import type { Account } from '../../accounts/types.js'
import {
  type AddBalanceParameters,
  addBalance,
} from '../../actions/test/addBalance.js'
import { clearTxpool } from '../../actions/test/clearTxpool.js'
import {
  type CreateBlockParameters,
  type CreateBlockReturnType,
  createBlock,
} from '../../actions/test/createBlock.js'
import { dropAllTransactions } from '../../actions/test/dropAllTransactions.js'
import {
  type DropTransactionParameters,
  type DropTransactionReturnType,
  dropTransaction,
} from '../../actions/test/dropTransaction.js'
import {
  type GetAutomineReturnType,
  getAutomine,
} from '../../actions/test/getAutomine.js'
import {
  type GetCurrentSyncPhaseReturnType,
  getCurrentSyncPhase,
} from '../../actions/test/getCurrentSyncPhase.js'
import {
  type GetIntervalMiningReturnType,
  getIntervalMining,
} from '../../actions/test/getIntervalMining.js'
import {
  type GetLocalNodeAddressesReturnType,
  getLocalNodeAddresses,
} from '../../actions/test/getLocalNodeAddresses.js'
import {
  type GetMetadataReturnType,
  getMetadata,
} from '../../actions/test/getMetadata.js'
import {
  type GetNodeInfoReturnType,
  getNodeInfo,
} from '../../actions/test/getNodeInfo.js'
import {
  type ImpersonateAccountParameters,
  impersonateAccount,
} from '../../actions/test/impersonateAccount.js'
import {
  type IncreaseTimeParameters,
  type IncreaseTimeReturnType,
  increaseTime,
} from '../../actions/test/increaseTime.js'
import { type MineParameters, mine } from '../../actions/test/mine.js'
import {
  type MineWithRefereesParameters,
  type MineWithRefereesReturnType,
  mineWithReferees,
} from '../../actions/test/mineWithReferees.js'
import {
  type RemoveBlockTimestampIntervalReturnType,
  removeBlockTimestampInterval,
} from '../../actions/test/removeBlockTimestampInterval.js'
import {
  type RemovePoolTransactionsParameters,
  removePoolTransactions,
} from '../../actions/test/removePoolTransactions.js'
import { type ReorgParameters, reorg } from '../../actions/test/reorg.js'
import { type ResetParameters, reset } from '../../actions/test/reset.js'
import {
  type RevertParameters,
  type RevertReturnType,
  revert,
} from '../../actions/test/revert.js'
import {
  type RollbackParameters,
  rollback,
} from '../../actions/test/rollback.js'
import {
  type SendUnsignedTransactionParameters,
  type SendUnsignedTransactionReturnType,
  sendUnsignedTransaction,
} from '../../actions/test/sendUnsignedTransaction.js'
import { setAutoImpersonate } from '../../actions/test/setAutoImpersonate.js'
import { setAutomine } from '../../actions/test/setAutomine.js'
import {
  type SetBalanceParameters,
  setBalance,
} from '../../actions/test/setBalance.js'
import {
  type SetBlockTimestampIntervalParameters,
  setBlockTimestampInterval,
} from '../../actions/test/setBlockTimestampInterval.js'
import {
  type SetCoinbaseParameters,
  setCoinbase,
} from '../../actions/test/setCoinbase.js'
import {
  type SetIntervalMiningParameters,
  setIntervalMining,
} from '../../actions/test/setIntervalMining.js'
import {
  type SetNextBlockTimestampParameters,
  setNextBlockTimestamp,
} from '../../actions/test/setNextBlockTimestamp.js'
import {
  type SetNonceParameters,
  setNonce,
} from '../../actions/test/setNonce.js'
import {
  type SetPivotParameters,
  type SetPivotReturnType,
  setPivot,
} from '../../actions/test/setPivot.js'
import {
  type SnapshotReturnType,
  snapshot,
} from '../../actions/test/snapshot.js'
import {
  type StopImpersonatingAccountParameters,
  stopImpersonatingAccount,
} from '../../actions/test/stopImpersonatingAccount.js'
import type { Chain } from '../../types/chain.js'
import type { Client } from '../createClient.js'
import type { Transport } from '../transports/createTransport.js'

export type TestActions<TChain extends Chain | undefined = Chain | undefined> =
  {
    addBalance: (args: AddBalanceParameters) => Promise<void>
    clearTxpool: () => Promise<void>
    createBlock: (
      args: CreateBlockParameters<TChain>,
    ) => Promise<CreateBlockReturnType>
    dropAllTransactions: () => Promise<void>
    dropTransaction: (
      args: DropTransactionParameters,
    ) => Promise<DropTransactionReturnType>
    getAutomine: () => Promise<GetAutomineReturnType>
    getCurrentSyncPhase: () => Promise<GetCurrentSyncPhaseReturnType>
    getIntervalMining: () => Promise<GetIntervalMiningReturnType>
    getLocalNodeAddresses: () => Promise<GetLocalNodeAddressesReturnType>
    getMetadata: () => Promise<GetMetadataReturnType>
    getNodeInfo: () => Promise<GetNodeInfoReturnType>
    impersonateAccount: (args: ImpersonateAccountParameters) => Promise<void>
    increaseTime: (
      args: IncreaseTimeParameters,
    ) => Promise<IncreaseTimeReturnType>
    mine: (args?: MineParameters | undefined) => Promise<void>
    mineWithReferees: (
      args: MineWithRefereesParameters,
    ) => Promise<MineWithRefereesReturnType>
    removeBlockTimestampInterval: () => Promise<RemoveBlockTimestampIntervalReturnType>
    removePoolTransactions: (
      args: RemovePoolTransactionsParameters,
    ) => Promise<void>
    reorg: (args: ReorgParameters<TChain>) => Promise<void>
    reset: (args?: ResetParameters | undefined) => Promise<void>
    revert: (args: RevertParameters) => Promise<RevertReturnType>
    rollback: (args?: RollbackParameters | undefined) => Promise<void>
    sendUnsignedTransaction: (
      args: SendUnsignedTransactionParameters<TChain>,
    ) => Promise<SendUnsignedTransactionReturnType>
    setAutoImpersonate: (enabled: boolean) => Promise<void>
    setAutomine: (enabled: boolean) => Promise<void>
    setBalance: (args: SetBalanceParameters) => Promise<void>
    setBlockTimestampInterval: (
      args: SetBlockTimestampIntervalParameters,
    ) => Promise<void>
    setCoinbase: (args: SetCoinbaseParameters) => Promise<void>
    setIntervalMining: (args: SetIntervalMiningParameters) => Promise<void>
    setNextBlockTimestamp: (
      args: SetNextBlockTimestampParameters,
    ) => Promise<void>
    setNonce: (args: SetNonceParameters) => Promise<void>
    setPivot: (args: SetPivotParameters) => Promise<SetPivotReturnType>
    snapshot: () => Promise<SnapshotReturnType>
    stopImpersonatingAccount: (
      args: StopImpersonatingAccountParameters,
    ) => Promise<void>
  }

export function testActions<
  TTransport extends Transport = Transport,
  TChain extends Chain | undefined = Chain | undefined,
  TAccount extends Account | undefined = Account | undefined,
>(client: Client<TTransport, TChain, TAccount>): TestActions<TChain> {
  return {
    addBalance: (args) => addBalance(client, args),
    clearTxpool: () => clearTxpool(client),
    createBlock: (args) => createBlock(client, args),
    dropAllTransactions: () => dropAllTransactions(client),
    dropTransaction: (args) => dropTransaction(client, args),
    getAutomine: () => getAutomine(client),
    getCurrentSyncPhase: () => getCurrentSyncPhase(client),
    getIntervalMining: () => getIntervalMining(client),
    getLocalNodeAddresses: () => getLocalNodeAddresses(client),
    getMetadata: () => getMetadata(client),
    getNodeInfo: () => getNodeInfo(client),
    impersonateAccount: (args) => impersonateAccount(client, args),
    increaseTime: (args) => increaseTime(client, args),
    mine: (args) => mine(client, args),
    mineWithReferees: (args) => mineWithReferees(client, args),
    removeBlockTimestampInterval: () => removeBlockTimestampInterval(client),
    removePoolTransactions: (args) => removePoolTransactions(client, args),
    reorg: (args) => reorg(client, args),
    reset: (args) => reset(client, args),
    revert: (args) => revert(client, args),
    rollback: (args) => rollback(client, args),
    sendUnsignedTransaction: (args) => sendUnsignedTransaction(client, args),
    setAutoImpersonate: (enabled) => setAutoImpersonate(client, enabled),
    setAutomine: (enabled) => setAutomine(client, enabled),
    setBalance: (args) => setBalance(client, args),
    setBlockTimestampInterval: (args) =>
      setBlockTimestampInterval(client, args),
    setCoinbase: (args) => setCoinbase(client, args),
    setIntervalMining: (args) => setIntervalMining(client, args),
    setNextBlockTimestamp: (args) => setNextBlockTimestamp(client, args),
    setNonce: (args) => setNonce(client, args),
    setPivot: (args) => setPivot(client, args),
    snapshot: () => snapshot(client),
    stopImpersonatingAccount: (args) => stopImpersonatingAccount(client, args),
  }
}
