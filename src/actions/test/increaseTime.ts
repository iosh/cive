import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type IncreaseTimeParameters = {
  /** The amount of seconds to jump forward in time. */
  seconds: number
}

export type IncreaseTimeReturnType = number

export type IncreaseTimeErrorType = RequestErrorType | ErrorType

export async function increaseTime<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { seconds }: IncreaseTimeParameters,
): Promise<IncreaseTimeReturnType> {
  return client.request({
    method: 'xcfx_increaseTime',
    params: [numberToHex(seconds)],
  })
}
