import type { Client } from '../../../clients/createClient.js'
import type { Transport } from '../../../clients/transports/createTransport.js'
import type { WebSocketTransport } from '../../../clients/transports/webSocket.js'
import type { UnionPick } from '../../../types/utils.js'

type SubscriptionTransport = NonNullable<
  ReturnType<WebSocketTransport>['value']
>
type SubscribeParameters = Parameters<SubscriptionTransport['subscribe']>[0]

export function shouldPoll(client: Client, poll?: boolean) {
  if (poll !== undefined) return poll
  const { transport } = client
  if (transport.type === 'fallback')
    return transport.transports[0].config.type !== 'webSocket'
  return transport.type !== 'webSocket'
}

function getSubscriptionTransport(client: Client): SubscriptionTransport {
  const { transport } = client
  if (transport.type === 'webSocket')
    return transport as Client<WebSocketTransport>['transport']
  if (transport.type === 'fallback') {
    const socket = transport.transports.find(
      (member: ReturnType<Transport>) => member.config.type === 'webSocket',
    )
    if (socket) return socket.value
  }
  throw new Error('A WebSocket transport is required for subscriptions.')
}

export function subscribe<result>(
  client: Client,
  parameters: UnionPick<SubscribeParameters, 'params'> & {
    onData: (result: result) => void
    onError?: ((error: Error) => void) | undefined
  },
) {
  const transport = getSubscriptionTransport(client)
  const { onData, onError } = parameters
  let subscribed = false
  return transport
    .subscribe({
      ...parameters,
      onData({ result }) {
        try {
          onData(result)
        } catch (error) {
          onError?.(error as Error)
        }
      },
      onError(error) {
        if (subscribed) onError?.(error)
      },
    })
    .then(({ unsubscribe }) => {
      subscribed = true
      return () => {
        unsubscribe().catch(() => {})
      }
    })
}
