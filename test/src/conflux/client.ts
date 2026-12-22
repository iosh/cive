import type { NodeConfig } from '@xcfx/node'
import type { Account, Address } from '~cive/accounts/types.js'
import { localhostNode } from '~cive/chains/definitions/localhost.js'
import {
  type Client,
  type ClientConfig,
  createClient,
} from '~cive/clients/createClient.js'
import { custom } from '~cive/clients/transports/custom.js'
import {
  http,
  type Transport,
  webSocket,
} from '~cive/clients/transports/index.js'
import type { ParseAccount } from '~cive/types/account.js'
import type { Chain } from '~cive/types/chain.js'
import type { EIP1193Provider } from '~cive/types/eip1193.js'
import type { ExactPartial } from '~cive/types/utils.js'
import { accounts } from '../constants.js'
import { createNode, currentNode, listenNode, remove } from './node.js'

type DefineConfluxParameters<chain extends Chain> = {
  chain: chain
}

type DefineConfluxReturnType<chain extends Chain> = {
  chain: chain
  clientConfig: ClientConfig<Transport, chain, undefined>
  getClient<
    config extends ExactPartial<
      Omit<ClientConfig, 'account' | 'chain'> & {
        account?: true | Address | Account | undefined
        chain?: Chain | undefined
      }
    >,
  >(
    config?: config | undefined,
  ): Client<
    config['transport'] extends Transport ? config['transport'] : Transport,
    config['chain'] extends false ? undefined : chain,
    config['account'] extends Address
      ? ParseAccount<config['account']>
      : config['account'] extends Account
        ? config['account']
        : config['account'] extends true
          ? ParseAccount<(typeof accounts)[0]['base32Address']>
          : undefined,
    undefined,
    { mode: 'conflux' }
  >
  rpcUrl: {
    http: string
    ws: string
  }
  listen(): Promise<{ http: string; ws: string }>
  stop(): Promise<void>
  start(config?: NodeConfig): Promise<void>
}

function defineConflux<const chain extends Chain>(
  parameters: DefineConfluxParameters<chain>,
): DefineConfluxReturnType<chain> {
  const { chain: chain_ } = parameters

  const rpcUrl = {
    http: chain_.rpcUrls.default.http[0] as string,
    ws: chain_.rpcUrls.default.webSocket?.[0] ?? 'ws://127.0.0.1:12537',
  }

  const chain = {
    ...chain_,
    name: `${chain_.name} (Local)`,
    rpcUrls: {
      default: {
        http: [rpcUrl.http],
        webSocket: [rpcUrl.ws],
      },
    },
  } as const satisfies Chain

  const inProcessProvider: EIP1193Provider = {
    async request(args: any) {
      if (!currentNode) {
        throw new Error('Local xcfx node has not been started')
      }
      return currentNode.core.request(args) as Promise<any>
    },
    on(event: string, listener: (...args: any[]) => void) {
      if (currentNode && event === 'message') {
        currentNode.core.on('message', listener)
      }
    },
    removeListener(event: string, listener: (...args: any[]) => void) {
      if (currentNode && event === 'message') {
        currentNode.core.removeListener('message', listener)
      }
    },
  }

  const clientConfig = {
    batch: {
      multicall: process.env.VITE_BATCH_MULTICALL === 'true',
    },
    chain,
    pollingInterval: 100,
    transport(args) {
      const { config, request, value } = (() => {
        if (process.env.VITE_NETWORK_TRANSPORT_MODE === 'webSocket')
          return webSocket(rpcUrl.ws)(args)
        if (process.env.VITE_NETWORK_TRANSPORT_MODE === 'http')
          return http(rpcUrl.http)(args)
        return custom(inProcessProvider)(args)
      })()

      return {
        config,
        async request({ method, params }: any, opts: any = {}) {
          return request({ method, params }, opts)
        },
        value,
      }
    },
  } as const satisfies ClientConfig

  async function listen() {
    const urls = await listenNode()
    rpcUrl.http = urls.http
    rpcUrl.ws = urls.ws
    return urls
  }

  return {
    chain,
    clientConfig,
    getClient(config) {
      return (
        createClient({
          ...clientConfig,
          ...config,
          account:
            config?.account === true
              ? accounts[0].base32Address
              : config?.account,
          chain: config?.chain || chain,
          transport: config?.transport ?? clientConfig.transport,
        }) as any
      ).extend(() => ({ mode: 'conflux' })) as never
    },
    rpcUrl,
    listen,
    async stop() {
      await remove()
    },
    async start(config) {
      await createNode(config)
      if (
        process.env.VITE_NETWORK_TRANSPORT_MODE === 'http' ||
        process.env.VITE_NETWORK_TRANSPORT_MODE === 'webSocket'
      ) {
        await listen()
      }
    },
  } as const
}

export const poolId = Number(process.env.VITEST_POOL_ID ?? 1)

export const devConflux = defineConflux({
  chain: localhostNode,
})
