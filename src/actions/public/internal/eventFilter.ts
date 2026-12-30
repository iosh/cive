import type { AbiEvent } from '../../../types/abitype.js'
import type { Log } from '../../../types/log.js'
import type { Hex, LogTopic } from '../../../types/misc.js'
import type { RpcLog } from '../../../types/rpc.js'
import {
  type EncodeEventTopicsParameters,
  encodeEventTopics,
} from '../../../utils/abi/encodeEventTopics.js'
import { parseEventLogs } from '../../../utils/abi/parseEventLogs.js'
import { decodeBase32Address } from '../../../utils/address/decodeBase32Address.js'
import { formatLog } from '../../../utils/formatters/log.js'

export function encodeEventFilterTopics({
  args,
  event,
  events,
}: {
  args?: unknown
  event?: AbiEvent | undefined
  events?: readonly unknown[] | undefined
}): LogTopic[] {
  if (event)
    return encodeEventTopics({
      abi: [event],
      args,
    } as EncodeEventTopicsParameters)
  if (!events) return []
  const signatures = (events as readonly AbiEvent[]).flatMap((item) =>
    encodeEventTopics({ abi: [item] }),
  )
  return [signatures as Hex[]]
}

export function createEventLogFormatter({
  abi,
  networkId,
  strict = false,
}: {
  abi?: readonly unknown[] | undefined
  networkId?: number | undefined
  strict?: boolean | undefined
}) {
  return (log: RpcLog): Log | undefined => {
    const formatted = formatLog(log)
    if (!abi) return formatted
    networkId ??= decodeBase32Address({ address: formatted.address }).networkId
    return parseEventLogs({ abi, logs: [formatted], networkId, strict })[0]
  }
}
