import { type RequestErrorType, numberToHex } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Account } from '../../types/account.js'
import type { EpochNumber, EpochTag } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import type { EpochTrace } from '../../types/trace.js'
import { formatEpochTrace } from '../../utils/formatters/trace.js'

export type TraceEpochParameters =
  | {
      epochNumber?: EpochNumber | undefined
      epochTag?: undefined
    }
  | {
      epochNumber?: undefined
      epochTag?: EpochTag | undefined
    }

export type TraceEpochReturnType = EpochTrace | null

export type TraceEpochErrorType = RequestErrorType | ErrorType

export async function traceEpoch<
  TChain extends Chain | undefined,
  TAccount extends Account | undefined,
>(
  client: Client<Transport, TChain, TAccount>,
  { epochNumber, epochTag = 'latest_state' }: TraceEpochParameters = {},
): Promise<TraceEpochReturnType> {
  const epoch =
    typeof epochNumber !== 'undefined' ? numberToHex(epochNumber) : epochTag
  const result = await client.request({
    method: 'trace_epoch',
    params: [epoch],
  })
  if (!result) return null
  return formatEpochTrace(result)
}
