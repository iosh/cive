import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hash } from '../../types/misc.js'

export type MineWithRefereesParameters = {
  /** Referee block hashes to include in the newly mined pivot block. */
  referees: readonly Hash[]
}

export type MineWithRefereesReturnType = Hash

export type MineWithRefereesErrorType = RequestErrorType | ErrorType

export async function mineWithReferees<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { referees }: MineWithRefereesParameters,
): Promise<MineWithRefereesReturnType> {
  return client.request({
    method: 'xcfx_mineWithReferees',
    params: [referees],
  })
}
