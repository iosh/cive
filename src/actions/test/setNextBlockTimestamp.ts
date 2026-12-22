import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type SetNextBlockTimestampParameters = {
  /** The timestamp (in seconds). */
  timestamp: bigint
}

export type SetNextBlockTimestampErrorType = RequestErrorType | ErrorType

export async function setNextBlockTimestamp<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { timestamp }: SetNextBlockTimestampParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_setNextBlockTimestamp',
    params: [numberToHex(timestamp)],
  })
}
