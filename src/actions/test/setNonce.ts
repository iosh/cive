import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type SetNonceParameters = {
  /** The account address. */
  address: Address
  /** The nonce to set. */
  nonce: number | bigint
}

export type SetNonceErrorType = RequestErrorType | ErrorType

export async function setNonce<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { address, nonce }: SetNonceParameters,
): Promise<void> {
  await client.request({
    method: 'xcfx_setNonce',
    params: [address, numberToHex(nonce)],
  })
}
