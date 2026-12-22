import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hash } from '../../types/misc.js'
import type { Quantity } from '../../types/rpc.js'
import type { ChainChange, EpochSummary } from '../../types/test.js'

export type SetPivotParameters = {
  /** Block hash to switch the pivot chain head to. */
  hash: Hash
}

export type SetPivotReturnType = ChainChange

export type SetPivotErrorType = RequestErrorType | ErrorType

function formatEpochSummary(summary: EpochSummary<Quantity>): EpochSummary {
  return {
    epochNumber: BigInt(summary.epochNumber),
    hash: summary.hash,
  }
}

export async function setPivot<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { hash }: SetPivotParameters,
): Promise<SetPivotReturnType> {
  const result = await client.request({
    method: 'xcfx_setPivot',
    params: [hash],
  })

  return {
    commonAncestor: formatEpochSummary(result.commonAncestor),
    oldHead: formatEpochSummary(result.oldHead),
    newHead: formatEpochSummary(result.newHead),
    removed: result.removed.map(formatEpochSummary),
    added: result.added.map(formatEpochSummary),
  }
}
