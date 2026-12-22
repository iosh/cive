import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { TestClient } from '../../clients/createTestClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { Chain } from '../../types/chain.js'

export type ResetParameters = {
  /** Forking options to reset to a remote network baseline. */
  forking?:
    | {
        /** Core Space HTTP(S) RPC URL. Must be provided together with `espaceUrl`. */
        coreUrl?: string | undefined
        /** eSpace HTTP(S) RPC URL. Must be provided together with `coreUrl`. */
        espaceUrl?: string | undefined
        /** Fixed Core Space epoch height to fork from. Defaults to remote `latest_state`. */
        epochNumber?: bigint | number | undefined
      }
    | undefined
}

export type ResetErrorType = RequestErrorType | ErrorType

export async function reset<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: TestClient<Transport, TChain, TAccount, false>,
  { forking }: ResetParameters = {},
): Promise<void> {
  if (!forking) {
    await client.request({
      method: 'xcfx_reset',
    })
    return
  }

  await client.request({
    method: 'xcfx_reset',
    params: [
      {
        forking: {
          ...(forking.coreUrl !== undefined
            ? { coreUrl: forking.coreUrl }
            : {}),
          ...(forking.espaceUrl !== undefined
            ? { espaceUrl: forking.espaceUrl }
            : {}),
          ...(forking.epochNumber !== undefined
            ? { epochNumber: numberToHex(forking.epochNumber) }
            : {}),
        },
      },
    ],
  })
}
