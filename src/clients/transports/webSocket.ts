import {
  RpcRequestError,
  SocketClosedError,
  UrlRequiredError,
  type UrlRequiredErrorType,
  WebSocketRequestError,
} from 'viem'
import {
  type GetSocketRpcClientParameters,
  type Socket,
  type SocketRpcClient,
  getSocketRpcClient,
} from 'viem/utils'
import type { Address } from '../../accounts/types.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Hash, LogTopic } from '../../types/misc.js'
import type { RpcRequest, RpcResponse } from '../../types/rpc.js'

import {
  type CreateTransportErrorType,
  type Transport,
  type TransportConfig,
  createTransport,
} from './createTransport.js'

export type GetWebSocketRpcClientOptions = Pick<
  GetSocketRpcClientParameters,
  'keepAlive' | 'reconnect'
>

type WebSocketTransportSubscribeParameters = {
  onData: (data: RpcResponse) => void
  onError?: ((error: any) => void) | undefined
}

type WebSocketTransportSubscribeReturnType = {
  subscriptionId: Hash
  unsubscribe: () => Promise<RpcResponse<boolean>>
}

type WebSocketTransportSubscribe = {
  subscribe(
    args: WebSocketTransportSubscribeParameters &
      (
        | {
            params: ['newHeads']
          }
        | {
            params: ['epochs'] | ['epochs', 'latest_mined' | 'latest_state']
          }
        | {
            params:
              | ['logs']
              | [
                  'logs',
                  {
                    address?: Address | Address[] | undefined
                    topics?: LogTopic[] | undefined
                  },
                ]
          }
      ),
  ): Promise<WebSocketTransportSubscribeReturnType>
}

export type WebSocketTransportConfig = {
  /**
   * Whether or not to send keep-alive ping messages.
   * @default true
   */
  keepAlive?: GetWebSocketRpcClientOptions['keepAlive'] | undefined
  /** The key of the WebSocket transport. */
  key?: TransportConfig['key'] | undefined
  /** Methods to include or exclude from executing RPC requests. */
  methods?: TransportConfig['methods'] | undefined
  /** The name of the WebSocket transport. */
  name?: TransportConfig['name'] | undefined
  /**
   * Whether or not to attempt to reconnect on socket failure.
   * @default true
   */
  reconnect?: GetWebSocketRpcClientOptions['reconnect'] | undefined
  /** The max number of times to retry. */
  retryCount?: TransportConfig['retryCount'] | undefined
  /** The base delay (in ms) between retries. */
  retryDelay?: TransportConfig['retryDelay'] | undefined
  /** The timeout (in ms) for async WebSocket requests. Default: 10_000 */
  timeout?: TransportConfig['timeout'] | undefined
}

export type WebSocketTransport = Transport<
  'webSocket',
  {
    /**
     * @deprecated use `getRpcClient` instead.
     */
    getSocket(): Promise<WebSocket>
    getRpcClient(): Promise<SocketRpcClient<WebSocket>>
    subscribe: WebSocketTransportSubscribe['subscribe']
  }
>

export type WebSocketTransportErrorType =
  | CreateTransportErrorType
  | UrlRequiredErrorType
  | ErrorType

const wrappedClients = new WeakMap<
  SocketRpcClient<WebSocket>,
  SocketRpcClient<WebSocket>
>()

function getWebSocketConstructor(): typeof WebSocket {
  const ctor =
    globalThis.WebSocket ??
    (typeof window !== 'undefined' ? window.WebSocket : undefined) ??
    (typeof self !== 'undefined' ? self.WebSocket : undefined)
  if (!ctor)
    throw new Error(
      'WebSocket is not available in this environment. Please use Node.js >= 22 or provide a global WebSocket implementation.',
    )
  return ctor
}

function toInternalSubscriptionMethod(method: string) {
  if (method === 'cfx_subscribe') return 'eth_subscribe'
  if (method === 'cfx_unsubscribe') return 'eth_unsubscribe'
  return method
}

function toConfluxSubscriptionMethod(method: string) {
  if (method === 'eth_subscribe') return 'cfx_subscribe'
  if (method === 'eth_unsubscribe') return 'cfx_unsubscribe'
  return method
}

async function getConfluxWebSocketRpcClient(
  url: string,
  options: GetWebSocketRpcClientOptions | undefined = {},
): Promise<SocketRpcClient<WebSocket>> {
  const { keepAlive, reconnect } = options

  const innerClient = await getSocketRpcClient<WebSocket>({
    async getSocket({ onClose, onError, onOpen, onResponse }) {
      const WebSocketCtor = getWebSocketConstructor()
      const socket = new WebSocketCtor(url)

      function onClose_() {
        socket.removeEventListener('close', onClose_)
        socket.removeEventListener('message', onMessage)
        socket.removeEventListener('error', onError)
        socket.removeEventListener('open', onOpen)
        onClose()
      }
      function onMessage({ data }: MessageEvent) {
        if (typeof data === 'string' && data.trim().length === 0) return

        try {
          const _data = JSON.parse(data)
          // Bridge Conflux `cfx_subscription` notifications to viem's
          // `getSocketRpcClient`, which tracks subscriptions under
          // `eth_subscription`.
          onResponse(
            _data.method === 'cfx_subscription'
              ? { ..._data, method: 'eth_subscription' }
              : _data,
          )
        } catch (error) {
          onError(error as Error)
        }
      }

      socket.addEventListener('close', onClose_)
      socket.addEventListener('message', onMessage)
      socket.addEventListener('error', onError)
      socket.addEventListener('open', onOpen)

      if (socket.readyState === WebSocketCtor.CONNECTING) {
        await new Promise<void>((resolve, reject) => {
          const handleOpen = () => {
            socket.removeEventListener('error', handleError)
            resolve()
          }
          const handleError = (event: Event) => {
            socket.removeEventListener('open', handleOpen)
            reject(event)
          }
          socket.addEventListener('open', handleOpen, { once: true })
          socket.addEventListener('error', handleError, { once: true })
        })
      }

      const { close: close_ } = socket

      return Object.assign(socket, {
        close() {
          close_.bind(socket)()
          onClose_()
        },
        ping() {
          try {
            if (
              socket.readyState === socket.CLOSED ||
              socket.readyState === socket.CLOSING
            )
              throw new WebSocketRequestError({
                url: socket.url,
                cause: new SocketClosedError({ url: socket.url }),
              })

            const body: RpcRequest = {
              jsonrpc: '2.0',
              id: null as any,
              method: 'cfx_epochNumber',
              params: [],
            }
            socket.send(JSON.stringify(body))
          } catch (error) {
            onError(error as Error)
          }
        },
        request({ body }) {
          if (
            socket.readyState === socket.CLOSED ||
            socket.readyState === socket.CLOSING
          )
            throw new WebSocketRequestError({
              body,
              url: socket.url,
              cause: new SocketClosedError({ url: socket.url }),
            })

          const wireBody =
            body.method === 'eth_subscribe' || body.method === 'eth_unsubscribe'
              ? { ...body, method: toConfluxSubscriptionMethod(body.method) }
              : body
          return socket.send(JSON.stringify(wireBody))
        },
      } as Socket<WebSocket>)
    },
    keepAlive,
    key: 'cive-webSocket',
    reconnect,
    url,
  })

  const cached = wrappedClients.get(innerClient)
  if (cached) return cached

  const client: SocketRpcClient<WebSocket> = {
    close() {
      innerClient.close()
    },
    get socket() {
      return innerClient.socket
    },
    request({ body, onError, onResponse }) {
      const internalBody =
        body.method === 'cfx_subscribe' || body.method === 'cfx_unsubscribe'
          ? { ...body, method: toInternalSubscriptionMethod(body.method) }
          : body
      return innerClient.request({
        body: internalBody,
        onError,
        onResponse(response) {
          onResponse(
            response.method === 'eth_subscription'
              ? ({ ...response, method: 'cfx_subscription' } as any)
              : response,
          )
        },
      })
    },
    requestAsync({ body, timeout }) {
      const internalBody =
        body.method === 'cfx_subscribe' || body.method === 'cfx_unsubscribe'
          ? { ...body, method: toInternalSubscriptionMethod(body.method) }
          : body
      return innerClient.requestAsync({ body: internalBody, timeout })
    },
    requests: innerClient.requests,
    subscriptions: innerClient.subscriptions,
    url: innerClient.url,
  }
  wrappedClients.set(innerClient, client)
  return client
}

/**
 * @description Creates a WebSocket transport that connects to a JSON-RPC API.
 */
export function webSocket(
  /** URL of the JSON-RPC API. Defaults to the chain's public RPC URL. */
  url?: string,
  config: WebSocketTransportConfig = {},
): WebSocketTransport {
  const {
    keepAlive,
    key = 'webSocket',
    methods,
    name = 'WebSocket JSON-RPC',
    reconnect,
    retryDelay,
  } = config
  return ({ chain, retryCount: retryCount_, timeout: timeout_ }) => {
    const retryCount = config.retryCount ?? retryCount_
    const timeout = timeout_ ?? config.timeout ?? 10_000
    const url_ = url || chain?.rpcUrls.default.webSocket?.[0]
    const wsRpcClientOpts = { keepAlive, reconnect }
    if (!url_) throw new UrlRequiredError()
    return createTransport(
      {
        key,
        methods,
        name,
        async request({ method, params }) {
          const body = { method, params }
          const rpcClient = await getConfluxWebSocketRpcClient(
            url_,
            wsRpcClientOpts,
          )
          const { error, result } = await rpcClient.requestAsync({
            body,
            timeout,
          })
          if (error)
            throw new RpcRequestError({
              body,
              error,
              url: url_,
            })
          return result
        },
        retryCount,
        retryDelay,
        timeout,
        type: 'webSocket',
      },
      {
        async getSocket() {
          const rpcClient = await getConfluxWebSocketRpcClient(
            url_,
            wsRpcClientOpts,
          )
          return Object.assign(rpcClient.socket, {
            requests: rpcClient.requests,
            subscriptions: rpcClient.subscriptions,
          })
        },
        getRpcClient() {
          return getConfluxWebSocketRpcClient(url_, wsRpcClientOpts)
        },
        async subscribe({ params, onData, onError }: any) {
          const rpcClient = await getConfluxWebSocketRpcClient(
            url_,
            wsRpcClientOpts,
          )
          // Updated when the subscription is re-established after a reconnect.
          let subscriptionId: Hash
          let unsubscribed = false
          function unsubscribe() {
            unsubscribed = true
            const promise = rpcClient.requestAsync({
              body: {
                method: 'cfx_unsubscribe',
                params: [subscriptionId],
              },
              timeout,
            }) as Promise<RpcResponse<boolean>>
            // The listener is already removed, and callers such as `watchEpochNumber`
            // do not await, so a failure must not become an unhandled rejection.
            promise.catch(() => {})
            return promise
          }
          await new Promise<any>((resolve, reject) =>
            rpcClient.request({
              body: {
                method: 'cfx_subscribe',
                params,
              },
              onError(error) {
                reject(error)
                onError?.(error)
                return
              },
              onResponse(response) {
                if (response.error) {
                  reject(response.error)
                  onError?.(response.error)
                  return
                }

                if (typeof response.id === 'number') {
                  subscriptionId = response.result
                  // Re-subscribed while an unsubscribe was in flight.
                  if (unsubscribed) unsubscribe()
                  resolve(response)
                  return
                }
                if (response.method !== ('cfx_subscription' as any)) return
                onData((response as any).params)
              },
            }),
          )
          return {
            get subscriptionId() {
              return subscriptionId
            },
            unsubscribe,
          }
        },
      },
    )
  }
}
