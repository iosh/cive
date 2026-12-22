import type { RequestErrorType } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'
import type { Hash } from '../../types/misc.js'

export type DropTransactionParameters = {
  /** The hash of the transaction to drop. */
  hash: Hash
}

export type DropTransactionReturnType = Hash | null

export type DropTransactionErrorType = RequestErrorType | ErrorType

export async function dropTransaction<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { hash }: DropTransactionParameters,
): Promise<DropTransactionReturnType> {
  return client.request({
    method: 'xcfx_dropTransaction',
    params: [hash],
  })
}
