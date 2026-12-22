import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { NodeInfo } from '../../types/test.js'

export type GetNodeInfoReturnType = NodeInfo

export type GetNodeInfoErrorType = RequestErrorType | ErrorType

export async function getNodeInfo<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
): Promise<GetNodeInfoReturnType> {
  const result = await client.request({
    method: 'xcfx_nodeInfo',
  })

  return {
    clientVersion: result.clientVersion,
    instanceId: result.instanceId,
    networkId: BigInt(result.networkId),
    chainIds: {
      core: BigInt(result.chainIds.core),
      espace: BigInt(result.chainIds.espace),
    },
    accounts: result.accounts,
    chain: {
      bestHash: result.chain.bestHash,
      epochNumber: BigInt(result.chain.epochNumber),
      latestState: BigInt(result.chain.latestState),
      latestConfirmed: BigInt(result.chain.latestConfirmed),
      latestFinalized: BigInt(result.chain.latestFinalized),
      latestCheckpoint: BigInt(result.chain.latestCheckpoint),
      coreBlockNumber: BigInt(result.chain.coreBlockNumber),
      coreBlockCount: BigInt(result.chain.coreBlockCount),
      timestamp: BigInt(result.chain.timestamp),
      poolTransactions: BigInt(result.chain.poolTransactions),
    },
    fork: result.fork
      ? {
          networkId: BigInt(result.fork.networkId),
          chainIds: {
            core: BigInt(result.fork.chainIds.core),
            espace: BigInt(result.fork.chainIds.espace),
          },
          genesisHash: result.fork.genesisHash,
          epochNumber: BigInt(result.fork.epochNumber),
          pivotHash: result.fork.pivotHash,
          coreBlockNumber: BigInt(result.fork.coreBlockNumber),
        }
      : null,
    mining:
      result.mining.mode === 'interval'
        ? {
            mode: 'interval',
            intervalSeconds: BigInt(result.mining.intervalSeconds),
            intervalNanoseconds: BigInt(result.mining.intervalNanoseconds),
          }
        : result.mining,
    limits: {
      maxTransactions: BigInt(result.limits.maxTransactions),
      maxStateControls: BigInt(result.limits.maxStateControls),
      stateHistoryLimit: BigInt(result.limits.stateHistoryLimit),
    },
    environment: {
      timeOffset: BigInt(result.environment.timeOffset),
      nextBlockTimestamp:
        result.environment.nextBlockTimestamp !== null
          ? BigInt(result.environment.nextBlockTimestamp)
          : null,
      blockTimestampInterval:
        result.environment.blockTimestampInterval !== null
          ? BigInt(result.environment.blockTimestampInterval)
          : null,
      coreAuthor: result.environment.coreAuthor,
      blockGasTarget: BigInt(result.environment.blockGasTarget),
      difficulty: BigInt(result.environment.difficulty),
    },
  }
}
