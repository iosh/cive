import {
  type ListenOptions,
  type Listener,
  type Node,
  type NodeConfig,
  createNode as createXcfxNode,
} from '@xcfx/node'
import {
  TEST_CHAIN_ID,
  TEST_EVM_CHAIN_ID,
  TEST_GENESIS_SECRETS,
} from '../constants.js'

export let currentNode: Node | null = null
export let currentListener: Listener | null = null

export async function createNode(config?: NodeConfig): Promise<Node> {
  if (currentNode) {
    await remove()
  }

  const node = await createXcfxNode({
    chainId: TEST_CHAIN_ID,
    espaceChainId: TEST_EVM_CHAIN_ID,
    mining: { mode: 'manual' },
    accounts: {
      privateKeys: TEST_GENESIS_SECRETS,
      balance: '10000000000000000000000',
    },
    ...config,
  })

  currentNode = node
  return node
}

export async function listenNode(
  options: ListenOptions = { core: 0, espace: false },
): Promise<{ http: string; ws: string }> {
  if (!currentNode) {
    throw new Error('Local xcfx node has not been started')
  }
  if (!currentListener) {
    currentListener = await currentNode.listen(options)
  }
  const core = currentListener.urls.core
  if (!core) {
    throw new Error('Core Space listener URL is not available')
  }
  return core
}

export async function remove(): Promise<void> {
  if (currentListener) {
    await currentListener.close()
    currentListener = null
  }
  if (currentNode) {
    await currentNode.close()
    currentNode = null
  }
}
