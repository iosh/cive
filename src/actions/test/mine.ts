import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type MineParameters = {
  /** Number of blocks to mine. Defaults to `1`. */
  blocks?: number | undefined
  /** Interval between each block in seconds. */
  interval?: number | undefined
}

export type MineErrorType = RequestErrorType | ErrorType

export async function mine<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { blocks = 1, interval }: MineParameters = {},
): Promise<void> {
  await client.request({
    method: 'xcfx_mine',
    params:
      typeof interval !== 'undefined'
        ? [numberToHex(blocks), numberToHex(interval)]
        : [numberToHex(blocks)],
  })
}
