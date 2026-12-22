import type { RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type StopImpersonatingAccountParameters = {
  /** The account address to stop impersonating. */
  address: Address
}

export type StopImpersonatingAccountErrorType = RequestErrorType | ErrorType

export async function stopImpersonatingAccount<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { address }: StopImpersonatingAccountParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_stopImpersonatingAccount',
    params: [address],
  })
}
