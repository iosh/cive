import { stringify } from 'viem/utils'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Epoch } from '../../types/block.js'
import type { Chain } from '../../types/chain.js'
import { observe } from '../../types/observe.js'
import type { Quantity } from '../../types/rpc.js'
import type { HasTransportType } from '../../types/transport.js'
import { subscribe } from './internal/watchTransport.js'

export type WatchEpochsParameters = {
  epochTag?: 'latest_mined' | 'latest_state' | undefined
  onEpoch: (epoch: Epoch, prevEpoch: Epoch | undefined) => void
  onError?: ((error: Error) => void) | undefined
}

export type WatchEpochsReturnType = () => void
export type WatchEpochsErrorType = ErrorType

export function watchEpochs<
  transport extends Transport,
  chain extends Chain | undefined,
>(
  client: Client<transport, chain>,
  parameters: HasTransportType<transport, 'webSocket'> extends true
    ? WatchEpochsParameters
    : never,
): WatchEpochsReturnType {
  return subscribeEpochs(client, parameters)
}

export function subscribeEpochs(
  client: Client,
  { epochTag, onEpoch, onError }: WatchEpochsParameters,
) {
  const observerId = stringify([
    'watchEpochs',
    client.uid,
    epochTag ?? 'latest_mined',
  ])
  let previous: Epoch | undefined
  return observe(
    observerId,
    {
      onEpoch(epoch: Epoch) {
        const prevEpoch = previous
        previous = epoch
        return onEpoch(epoch, prevEpoch)
      },
      onError,
    },
    (emit) =>
      subscribe<Epoch<Quantity>>(client, {
        params: epochTag ? ['epochs', epochTag] : ['epochs'],
        onData({ epochNumber, epochHashesOrdered }) {
          emit.onEpoch({ epochNumber: BigInt(epochNumber), epochHashesOrdered })
        },
        onError: emit.onError,
      }),
  )
}
