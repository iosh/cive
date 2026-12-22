import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type AddBalanceParameters = {
  /** The address of the account. */
  address: Address
  /** Amount in Drip to add to the balance. */
  value: bigint
}

export type AddBalanceErrorType = RequestErrorType | ErrorType

export async function addBalance<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { address, value }: AddBalanceParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_addBalance',
    params: [address, numberToHex(value)],
  })
}
