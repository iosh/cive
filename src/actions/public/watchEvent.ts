import {
  InvalidRequestRpcError,
  MethodNotFoundRpcError,
  MethodNotSupportedRpcError,
  UnsupportedProviderMethodError,
} from 'viem'
import { stringify } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { AbiEvent } from '../../types/abitype.js'
import type { Chain } from '../../types/chain.js'
import type { Log } from '../../types/log.js'
import { observe } from '../../types/observe.js'
import type { RpcFilterRevert, RpcLog } from '../../types/rpc.js'
import type { GetPollOptions } from '../../types/transport.js'
import { getAction } from '../../utils/getAction.js'
import { poll } from '../../utils/poll.js'
import {
  type CreateEventFilterErrorType,
  type CreateEventFilterParameters,
  createEventFilter,
} from './createEventFilter.js'
import {
  type GetFilterChangesErrorType,
  getFilterChanges,
} from './getFilterChanges.js'
import type { EventFilterOptions, GetLogsReturnType } from './getLogs.js'
import {
  createEventLogFormatter,
  encodeEventFilterTopics,
} from './internal/eventFilter.js'
import { shouldPoll, subscribe } from './internal/watchTransport.js'
import { uninstallFilter } from './uninstallFilter.js'

export type OnReorgParameter = { fromEpoch: bigint }

export type WatchEventOptions<
  logs extends Log[],
  transport extends Transport,
> = {
  onLogs: (logs: logs) => void
  onReorg?: ((reorg: OnReorgParameter) => void) | undefined
  onError?: ((error: Error) => void) | undefined
} & GetPollOptions<transport>

export type WatchEventParameters<
  abiEvent extends AbiEvent | undefined = undefined,
  abiEvents extends readonly AbiEvent[] | undefined = abiEvent extends AbiEvent
    ? [abiEvent]
    : undefined,
  strict extends boolean | undefined = undefined,
  transport extends Transport = Transport,
> = EventFilterOptions<abiEvent, abiEvents, strict> &
  WatchEventOptions<GetLogsReturnType<abiEvent, abiEvents, strict>, transport>

export type WatchEventReturnType = () => void
export type WatchEventErrorType =
  | CreateEventFilterErrorType
  | GetFilterChangesErrorType

export function watchEvent<
  transport extends Transport,
  chain extends Chain | undefined,
  const abiEvent extends AbiEvent | undefined = undefined,
  const abiEvents extends
    | readonly AbiEvent[]
    | undefined = abiEvent extends AbiEvent ? [abiEvent] : undefined,
  strict extends boolean | undefined = undefined,
>(
  client: Client<transport, chain>,
  parameters: WatchEventParameters<abiEvent, abiEvents, strict, transport>,
): WatchEventReturnType {
  const {
    address,
    args,
    event,
    events,
    strict = false,
    onError,
    onLogs,
    onReorg,
    batch = true,
    pollingInterval = client.pollingInterval,
  } = parameters
  if (events?.some((item) => item.anonymous))
    throw new Error('Watch anonymous events individually with `event`.')

  const polling = shouldPoll(client, parameters.poll)
  const options = { address, args, event, events, strict }
  const observerId = stringify([
    'watchEvent',
    client.uid,
    options,
    polling ? [pollingInterval, batch] : false,
  ])
  const callbacks = {
    onLogs: onLogs as (logs: Log[]) => void,
    onReorg,
    onError,
  }

  if (!polling)
    return observe(observerId, callbacks, (emit) => {
      const topics = encodeEventFilterTopics(options)
      const format = createEventLogFormatter({
        abi: events ?? (event ? [event] : undefined),
        networkId: client.chain?.id,
        strict,
      })
      return subscribe<RpcLog | RpcFilterRevert>(client, {
        params: ['logs', { address, topics }],
        onData(result) {
          if ('revertTo' in result) {
            emit.onReorg?.({ fromEpoch: BigInt(result.revertTo) + 1n })
            return
          }
          const log = format(result)
          if (log) emit.onLogs([log])
        },
        onError: emit.onError,
      })
    })

  return observe(observerId, callbacks, async (emit, stop) => {
    const filter = await getAction(
      client,
      createEventFilter,
      'createEventFilter',
    )(
      options as CreateEventFilterParameters<
        AbiEvent,
        readonly AbiEvent[],
        boolean
      >,
    )
    const getChanges = getAction(client, getFilterChanges, 'getFilterChanges')
    const unpoll = poll(
      async () => {
        try {
          const changes = await getChanges({ filter })
          let logs: Log[] = []
          for (const change of changes) {
            if ('revertTo' in change) {
              if (logs.length) emit.onLogs(logs)
              logs = []
              emit.onReorg?.({ fromEpoch: change.revertTo })
            } else if (batch) logs.push(change)
            else emit.onLogs([change])
          }
          if (logs.length) emit.onLogs(logs)
        } catch (error) {
          if (
            error instanceof MethodNotFoundRpcError ||
            error instanceof MethodNotSupportedRpcError ||
            error instanceof UnsupportedProviderMethodError ||
            (error instanceof InvalidRequestRpcError &&
              /^filter not found$/i.test(error.details))
          )
            stop(error)
          else emit.onError?.(error as Error)
        }
      },
      { interval: pollingInterval },
    )
    return () => {
      unpoll()
      getAction(
        client,
        uninstallFilter,
        'uninstallFilter',
      )({ filter }).catch(() => {})
    }
  })
}
