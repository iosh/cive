import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type RollbackParameters = {
  /**
   * The number of epochs to roll back from the pivot head.
   * @default 1
   */
  depth?: number | undefined
}

export type RollbackErrorType = RequestErrorType | ErrorType

export async function rollback<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { depth }: RollbackParameters = {},
): Promise<void> {
  await client.request({
    method: 'xcfx_rollback',
    ...(typeof depth !== 'undefined' ? { params: [numberToHex(depth)] } : {}),
  })
}
