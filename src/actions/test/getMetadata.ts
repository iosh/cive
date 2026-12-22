import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hash } from '../../types/misc.js'
import type { Quantity } from '../../types/rpc.js'
import type { NodeMetadata } from '../../types/test.js'

export type GetMetadataReturnType = NodeMetadata

export type GetMetadataErrorType = RequestErrorType | ErrorType

export async function getMetadata<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
): Promise<GetMetadataReturnType> {
  const result = await client.request({
    method: 'xcfx_metadata',
  })

  const snapshots: Record<Quantity, readonly [bigint, Hash]> = {}
  for (const [id, [blockNumber, hash]] of Object.entries(result.snapshots)) {
    snapshots[id as Quantity] = [BigInt(blockNumber), hash]
  }

  return {
    clientVersion: result.clientVersion,
    clientSemver: result.clientSemver,
    clientCommitSha: result.clientCommitSha,
    chainId: result.chainId,
    instanceId: result.instanceId,
    latestBlockNumber: BigInt(result.latestBlockNumber),
    latestBlockHash: result.latestBlockHash,
    forkedNetwork: result.forkedNetwork
      ? {
          chainId: result.forkedNetwork.chainId,
          forkBlockNumber: BigInt(result.forkedNetwork.forkBlockNumber),
          forkBlockHash: result.forkedNetwork.forkBlockHash,
        }
      : null,
    snapshots,
  }
}
