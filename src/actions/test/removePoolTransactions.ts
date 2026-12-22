import type { RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type RemovePoolTransactionsParameters = {
  /** The sender address whose pending pool transactions will be removed. */
  address: Address
}

export type RemovePoolTransactionsErrorType = RequestErrorType | ErrorType

export async function removePoolTransactions<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { address }: RemovePoolTransactionsParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_removePoolTransactions',
    params: [address],
  })
}
