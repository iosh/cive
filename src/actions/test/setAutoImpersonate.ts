import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type SetAutoImpersonateErrorType = RequestErrorType | ErrorType

export async function setAutoImpersonate<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  enabled: boolean,
): Promise<void> {
  await client.request({
    method: 'xcfx_autoImpersonateAccount',
    params: [enabled],
  })
}
