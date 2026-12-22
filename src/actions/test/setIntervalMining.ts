import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type SetIntervalMiningParameters = {
  /** The mining interval in seconds. Setting to `0` disables interval mining. */
  interval: number
}

export type SetIntervalMiningErrorType = RequestErrorType | ErrorType

export async function setIntervalMining<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { interval }: SetIntervalMiningParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_setIntervalMining',
    params: [interval],
  })
}
