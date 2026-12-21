import { numberToHex } from 'viem/utils'
import type { NumberToHexErrorType, RequestErrorType } from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'

export type GetNextNonceParameters = {
  address: Address
  /**
   * Whether to query `txpool_nextNonce` first.
   * Defaults to `true` when neither `epochNumber` nor `epochTag` is provided, and `false` otherwise.
   */
  tryTxPool?: boolean | undefined
} & (
  | {
      /**
       * @default 'latest_state'
       */
      epochTag?: Exclude<EpochTag, 'latest_mined'> | undefined
      epochNumber?: never | undefined
    }
  | {
      epochTag?: never | undefined
      epochNumber?: EpochNumber | undefined
    }
)

export type GetNextNonceReturnType = number

export type GetNextNonceErrorType =
  | RequestErrorType
  | NumberToHexErrorType
  | ErrorType

export async function getNextNonce<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  { address, epochNumber, tryTxPool, epochTag }: GetNextNonceParameters,
): Promise<GetNextNonceReturnType> {
  const defaultFn = async () => {
    const _epochNumber =
      typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : undefined
    const nonce = await client.request({
      method: 'cfx_getNextNonce',
      params: [address, _epochNumber || epochTag || 'latest_state'],
    })
    return Number(nonce)
  }

  const shouldTryTxPool =
    typeof tryTxPool !== 'undefined'
      ? tryTxPool
      : typeof epochNumber === 'undefined' && typeof epochTag === 'undefined'

  try {
    if (shouldTryTxPool) {
      const nonce = await client.request({
        method: 'txpool_nextNonce',
        params: [address],
      })
      return Number(nonce)
    }
    return defaultFn()
  } catch {
    return defaultFn()
  }
}
