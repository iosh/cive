import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type SetBalanceParameters = {
  /** The address of the account. */
  address: Address
  /** Amount in Drip to set as the balance. */
  value: bigint
}

export type SetBalanceErrorType = RequestErrorType | ErrorType

export async function setBalance<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { address, value }: SetBalanceParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_setBalance',
    params: [address, numberToHex(value)],
  })
}
