import { numberToHex } from 'viem/utils'
import type { Address, HexAddress } from '../../accounts/types.js'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Chain } from '../../types/chain.js'
import type { RpcTraceFilter } from '../../types/rpc.js'
import type { LocalizedTrace, TraceFilter } from '../../types/trace.js'
import type { ExactPartial } from '../../types/utils.js'
import { base32AddressToHex } from '../../utils/address/base32AddressToHex.js'
import { formatLocalizedTrace } from '../../utils/formatters/trace.js'

export type TraceFilterParameters = TraceFilter

export type TraceFilterReturnType = LocalizedTrace[] | null

function toHexAddress(address: Address | HexAddress): HexAddress {
  return address.startsWith('0x') || address.startsWith('0X')
    ? (`0x${address.slice(2)}` as HexAddress)
    : base32AddressToHex({ address: address as Address })
}

function formatFilterAddress(
  address: Address | HexAddress | (Address | HexAddress)[] | undefined,
): HexAddress | HexAddress[] | undefined {
  if (typeof address === 'undefined') return undefined
  return Array.isArray(address)
    ? address.map(toHexAddress)
    : toHexAddress(address)
}

export async function traceFilter<TChain extends Chain | undefined>(
  client: Client<Transport, TChain>,
  {
    fromEpoch,
    toEpoch,
    fromAddress,
    toAddress,
    blockHashes,
    actionTypes,
    after,
    count,
  }: TraceFilterParameters = {},
): Promise<TraceFilterReturnType> {
  const filter: ExactPartial<RpcTraceFilter> = {}

  if (typeof fromEpoch !== 'undefined')
    filter.fromEpoch =
      typeof fromEpoch === 'bigint' ? numberToHex(fromEpoch) : fromEpoch
  if (typeof toEpoch !== 'undefined')
    filter.toEpoch =
      typeof toEpoch === 'bigint' ? numberToHex(toEpoch) : toEpoch
  const formattedFromAddress = formatFilterAddress(fromAddress)
  if (typeof formattedFromAddress !== 'undefined')
    filter.fromAddress = formattedFromAddress
  const formattedToAddress = formatFilterAddress(toAddress)
  if (typeof formattedToAddress !== 'undefined')
    filter.toAddress = formattedToAddress
  if (typeof blockHashes !== 'undefined') filter.blockHashes = blockHashes
  if (typeof actionTypes !== 'undefined') filter.actionTypes = actionTypes
  if (typeof after !== 'undefined') filter.after = numberToHex(after)
  if (typeof count !== 'undefined') filter.count = numberToHex(count)

  const result = await client.request({
    method: 'trace_filter',
    params: [filter],
  })
  if (!result) return null
  return result.map(formatLocalizedTrace)
}
