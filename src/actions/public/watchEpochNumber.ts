import { stringify } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Chain } from '../../types/chain.js'
import { observe } from '../../types/observe.js'
import type { HasTransportType } from '../../types/transport.js'
import { getAction } from '../../utils/getAction.js'
import { type PollErrorType, poll } from '../../utils/poll.js'
import {
  type GetEpochNumberParameters,
  type GetEpochNumberReturnType,
  getEpochNumber,
} from './getEpochNumber.js'
import { shouldPoll } from './internal/watchTransport.js'
import { subscribeEpochs } from './watchEpochs.js'

export type OnEpochNumberParameter = GetEpochNumberReturnType
export type OnEpochNumberFn = (
  epochNumber: OnEpochNumberParameter,
  prevEpochNumber: OnEpochNumberParameter | undefined,
) => void

export type WatchEpochNumberParameters<
  transport extends Transport = Transport,
> = {
  /** The callback to call when a new Epoch number is received. */
  onEpochNumber: OnEpochNumberFn
  /** The callback to call when an error occurred when trying to get for a new Epoch. */
  onError?: ((error: Error) => void) | undefined
  epochTag?: GetEpochNumberParameters['epochTag']
} & (
  | (HasTransportType<transport, 'webSocket'> extends true
      ? {
          emitMissed?: undefined
          emitOnBegin?: undefined
          /** Whether or not the WebSocket Transport should poll the JSON-RPC, rather than using `cfx_subscribe`. */
          poll?: false | undefined
          pollingInterval?: undefined
        }
      : never)
  | {
      /** Whether or not to emit the missed Epoch numbers to the callback. */
      emitMissed?: boolean | undefined
      /** Whether or not to emit the latest Epoch number to the callback when the subscription opens. */
      emitOnBegin?: boolean | undefined
      poll?: true | undefined
      /** Polling frequency (in ms). Defaults to Client's pollingInterval config. */
      pollingInterval?: number | undefined
    }
)

export type WatchEpochNumberReturnType = () => void

export type WatchEpochNumberErrorType = PollErrorType | ErrorType

export function watchEpochNumber<
  chain extends Chain | undefined,
  transport extends Transport,
>(
  client: Client<transport, chain>,
  {
    emitOnBegin = false,
    emitMissed = false,
    onEpochNumber,
    onError,
    poll: poll_,
    pollingInterval = client.pollingInterval,
    epochTag,
  }: WatchEpochNumberParameters<transport>,
): WatchEpochNumberReturnType {
  const supportsEpochSubscription =
    !epochTag || epochTag === 'latest_mined' || epochTag === 'latest_state'

  if (supportsEpochSubscription && !shouldPoll(client, poll_))
    return subscribeEpochs(client, {
      epochTag,
      onEpoch: (epoch, previous) =>
        onEpochNumber(epoch.epochNumber, previous?.epochNumber),
      onError,
    })

  let prevEpochNumber: GetEpochNumberReturnType | undefined

  const observerId = stringify([
    'watchEpochNumber',
    client.uid,
    emitOnBegin,
    emitMissed,
    pollingInterval,
    epochTag,
  ])

  return observe(observerId, { onEpochNumber, onError }, (emit) =>
    poll(
      async () => {
        try {
          const epochNumber = await getAction(
            client,
            getEpochNumber,
            'getEpochNumber',
          )({ cacheTime: 0, epochTag })
          if (prevEpochNumber && epochNumber <= prevEpochNumber) return
          if (prevEpochNumber !== undefined && emitMissed) {
            for (
              let missed = prevEpochNumber + 1n;
              missed < epochNumber;
              missed++
            ) {
              emit.onEpochNumber(missed, prevEpochNumber)
              prevEpochNumber = missed
            }
          }
          emit.onEpochNumber(epochNumber, prevEpochNumber)
          prevEpochNumber = epochNumber
        } catch (error) {
          emit.onError?.(error as Error)
        }
      },
      { emitOnBegin, interval: pollingInterval },
    ),
  )
}
