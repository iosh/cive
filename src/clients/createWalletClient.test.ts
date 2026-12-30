import { assertType, describe, expect, test, vi } from 'vitest'
import { accounts, getTestAccount } from '~test/src/constants.js'
import type { PrivateKeyAccount } from '../accounts/index.js'
import { privateKeyToAccount } from '../accounts/privateKeyToAccount.js'
import { localhostNode } from '../chains/definitions/localhost.js'
import type { EIP1193RequestFn, WalletRpcSchema } from '../types/eip1193.js'
import { createWalletClient } from './createWalletClient.js'
import { publicActions } from './decorators/public.js'
import { testActions } from './decorators/test.js'
import { createTransport } from './transports/createTransport.js'
import { custom } from './transports/custom.js'
import { http } from './transports/http.js'
import { webSocket } from './transports/webSocket.js'
const sourceAccount = getTestAccount(accounts[0])
const mockTransport = () =>
  createTransport({
    key: 'mock',
    name: 'Mock Transport',
    request: vi.fn(() => null) as any,
    type: 'mock',
  })

test('creates', () => {
  const { uid, ...client } = createWalletClient({
    transport: mockTransport,
  })

  assertType<EIP1193RequestFn<WalletRpcSchema>>(client.request)
  assertType<{
    account?: undefined
  }>(client)
  expect(uid).toBeDefined()
  expect(client).toMatchInlineSnapshot(`
    {
      "account": undefined,
      "addChain": [Function],
      "batch": undefined,
      "cacheTime": 4000,
      "ccipRead": undefined,
      "chain": undefined,
      "deployContract": [Function],
      "extend": [Function],
      "getAddresses": [Function],
      "getChainId": [Function],
      "getPermissions": [Function],
      "key": "wallet",
      "name": "Wallet Client",
      "pollingInterval": 4000,
      "prepareTransactionRequest": [Function],
      "request": [Function],
      "requestAddresses": [Function],
      "requestPermissions": [Function],
      "sendRawTransaction": [Function],
      "sendTransaction": [Function],
      "signMessage": [Function],
      "signTransaction": [Function],
      "signTypedData": [Function],
      "switchChain": [Function],
      "transport": {
        "key": "mock",
        "methods": undefined,
        "name": "Mock Transport",
        "request": [MockFunction],
        "retryCount": 3,
        "retryDelay": 150,
        "timeout": undefined,
        "type": "mock",
      },
      "type": "walletClient",
      "watchAsset": [Function],
      "writeContract": [Function],
    }
  `)
})

describe('args: account', () => {
  test('local account', () => {
    const { uid, ...client } = createWalletClient({
      account: privateKeyToAccount(accounts[0].privateKey, {
        networkId: accounts[0].netId,
      }),
      transport: mockTransport,
    })
    assertType<{
      account: PrivateKeyAccount
    }>(client)
    expect(uid).toBeDefined()
    expect(client).toMatchInlineSnapshot(`
      {
        "account": {
          "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
          "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
          "signMessage": [Function],
          "signTransaction": [Function],
          "signTypedData": [Function],
          "source": "privateKey",
          "type": "local",
        },
        "addChain": [Function],
        "batch": undefined,
        "cacheTime": 4000,
        "ccipRead": undefined,
        "chain": undefined,
        "deployContract": [Function],
        "extend": [Function],
        "getAddresses": [Function],
        "getChainId": [Function],
        "getPermissions": [Function],
        "key": "wallet",
        "name": "Wallet Client",
        "pollingInterval": 4000,
        "prepareTransactionRequest": [Function],
        "request": [Function],
        "requestAddresses": [Function],
        "requestPermissions": [Function],
        "sendRawTransaction": [Function],
        "sendTransaction": [Function],
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "switchChain": [Function],
        "transport": {
          "key": "mock",
          "methods": undefined,
          "name": "Mock Transport",
          "request": [MockFunction],
          "retryCount": 3,
          "retryDelay": 150,
          "timeout": undefined,
          "type": "mock",
        },
        "type": "walletClient",
        "watchAsset": [Function],
        "writeContract": [Function],
      }
    `)
  })
})

describe('args: transport', () => {
  test('custom', () => {
    const { uid, ...client } = createWalletClient({
      transport: custom({ request: async () => null }),
    })

    expect(uid).toBeDefined()
    expect(client).toMatchInlineSnapshot(`
      {
        "account": undefined,
        "addChain": [Function],
        "batch": undefined,
        "cacheTime": 4000,
        "ccipRead": undefined,
        "chain": undefined,
        "deployContract": [Function],
        "extend": [Function],
        "getAddresses": [Function],
        "getChainId": [Function],
        "getPermissions": [Function],
        "key": "wallet",
        "name": "Wallet Client",
        "pollingInterval": 4000,
        "prepareTransactionRequest": [Function],
        "request": [Function],
        "requestAddresses": [Function],
        "requestPermissions": [Function],
        "sendRawTransaction": [Function],
        "sendTransaction": [Function],
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "switchChain": [Function],
        "transport": {
          "key": "custom",
          "methods": undefined,
          "name": "Custom Provider",
          "request": [Function],
          "retryCount": 3,
          "retryDelay": 150,
          "timeout": undefined,
          "type": "custom",
        },
        "type": "walletClient",
        "watchAsset": [Function],
        "writeContract": [Function],
      }
    `)
  })

  test('http', () => {
    const { uid, ...client } = createWalletClient({
      transport: http(localhostNode.rpcUrls.default.http[0]),
    })

    expect(uid).toBeDefined()
    expect(client).toMatchInlineSnapshot(`
      {
        "account": undefined,
        "addChain": [Function],
        "batch": undefined,
        "cacheTime": 4000,
        "ccipRead": undefined,
        "chain": undefined,
        "deployContract": [Function],
        "extend": [Function],
        "getAddresses": [Function],
        "getChainId": [Function],
        "getPermissions": [Function],
        "key": "wallet",
        "name": "Wallet Client",
        "pollingInterval": 4000,
        "prepareTransactionRequest": [Function],
        "request": [Function],
        "requestAddresses": [Function],
        "requestPermissions": [Function],
        "sendRawTransaction": [Function],
        "sendTransaction": [Function],
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "switchChain": [Function],
        "transport": {
          "fetchOptions": undefined,
          "key": "http",
          "methods": undefined,
          "name": "HTTP JSON-RPC",
          "request": [Function],
          "retryCount": 3,
          "retryDelay": 150,
          "timeout": 10000,
          "type": "http",
          "url": "http://127.0.0.1:12537",
        },
        "type": "walletClient",
        "watchAsset": [Function],
        "writeContract": [Function],
      }
    `)
  })

  test('webSocket', () => {
    const { uid, ...client } = createWalletClient({
      chain: localhostNode,
      transport: webSocket(localhostNode.rpcUrls.default.webSocket[0]),
    })

    expect(uid).toBeDefined()
    expect(client).toMatchInlineSnapshot(`
      {
        "account": undefined,
        "addChain": [Function],
        "batch": undefined,
        "cacheTime": 4000,
        "ccipRead": undefined,
        "chain": {
          "fees": undefined,
          "formatters": undefined,
          "id": 201029,
          "name": "Localhost",
          "nativeCurrency": {
            "decimals": 18,
            "name": "CFX",
            "symbol": "CFX",
          },
          "rpcUrls": {
            "default": {
              "http": [
                "http://127.0.0.1:12537",
              ],
              "webSocket": [
                "ws://127.0.0.1:12537",
              ],
            },
          },
          "serializers": undefined,
        },
        "deployContract": [Function],
        "extend": [Function],
        "getAddresses": [Function],
        "getChainId": [Function],
        "getPermissions": [Function],
        "key": "wallet",
        "name": "Wallet Client",
        "pollingInterval": 4000,
        "prepareTransactionRequest": [Function],
        "request": [Function],
        "requestAddresses": [Function],
        "requestPermissions": [Function],
        "sendRawTransaction": [Function],
        "sendTransaction": [Function],
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "switchChain": [Function],
        "transport": {
          "getRpcClient": [Function],
          "getSocket": [Function],
          "key": "webSocket",
          "methods": undefined,
          "name": "WebSocket JSON-RPC",
          "request": [Function],
          "retryCount": 3,
          "retryDelay": 150,
          "subscribe": [Function],
          "timeout": 10000,
          "type": "webSocket",
        },
        "type": "walletClient",
        "watchAsset": [Function],
        "writeContract": [Function],
      }
    `)
  })

  test('extend', () => {
    const { uid: _, ...client } = createWalletClient({
      account: sourceAccount,
      chain: localhostNode,
      transport: http(),
    })
      .extend(publicActions)
      .extend(testActions)

    expect(client).toMatchInlineSnapshot(`
      {
        "account": {
          "address": "net201029:aam085e78n2f8hy6c02u5tz7vbj6xreef6a6stzj3x",
          "publicKey": "0x048064bd213c0f12a2caf3521e178f70e29fe8a47f4f3ca49370a65547b5401ae75cdd9d2c9ee4461f55cce87b81f8422dfa51a6798b8bcbe5afde60405c8099a2",
          "signMessage": [Function],
          "signTransaction": [Function],
          "signTypedData": [Function],
          "source": "privateKey",
          "type": "local",
        },
        "addBalance": [Function],
        "addChain": [Function],
        "batch": undefined,
        "cacheTime": 4000,
        "call": [Function],
        "ccipRead": undefined,
        "chain": {
          "fees": undefined,
          "formatters": undefined,
          "id": 201029,
          "name": "Localhost",
          "nativeCurrency": {
            "decimals": 18,
            "name": "CFX",
            "symbol": "CFX",
          },
          "rpcUrls": {
            "default": {
              "http": [
                "http://127.0.0.1:12537",
              ],
              "webSocket": [
                "ws://127.0.0.1:12537",
              ],
            },
          },
          "serializers": undefined,
        },
        "checkBalanceAgainstTransaction": [Function],
        "clearTxpool": [Function],
        "createBlock": [Function],
        "createBlockFilter": [Function],
        "createContractEventFilter": [Function],
        "createEventFilter": [Function],
        "createPendingTransactionFilter": [Function],
        "deployContract": [Function],
        "dropAllTransactions": [Function],
        "dropTransaction": [Function],
        "estimateContractGasAndCollateral": [Function],
        "estimateFeesPerGas": [Function],
        "estimateGasAndCollateral": [Function],
        "estimateMaxPriorityFeePerGas": [Function],
        "extend": [Function],
        "getAccount": [Function],
        "getAccountPendingInfo": [Function],
        "getAccountPendingTransactions": [Function],
        "getAccumulateInterestRate": [Function],
        "getAddresses": [Function],
        "getAdmin": [Function],
        "getAutomine": [Function],
        "getBalance": [Function],
        "getBestBlockHash": [Function],
        "getBlock": [Function],
        "getBlockByHashWithPivotAssumption": [Function],
        "getBlockRewardInfo": [Function],
        "getBlocksByEpoch": [Function],
        "getChainId": [Function],
        "getClientVersion": [Function],
        "getCode": [Function],
        "getCollateralForStorage": [Function],
        "getCollateralInfo": [Function],
        "getConfirmationRiskByHash": [Function],
        "getContractEvents": [Function],
        "getCurrentSyncPhase": [Function],
        "getDepositList": [Function],
        "getEpochNumber": [Function],
        "getEpochReceipts": [Function],
        "getFeeBurnt": [Function],
        "getFeeHistory": [Function],
        "getFilterChanges": [Function],
        "getFilterLogs": [Function],
        "getGasPrice": [Function],
        "getInterestRate": [Function],
        "getIntervalMining": [Function],
        "getLocalNodeAddresses": [Function],
        "getLogs": [Function],
        "getMetadata": [Function],
        "getNextNonce": [Function],
        "getNodeInfo": [Function],
        "getParamsFromVote": [Function],
        "getPermissions": [Function],
        "getPoSAccount": [Function],
        "getPoSAccountByPowAddress": [Function],
        "getPoSBlock": [Function],
        "getPoSCommittee": [Function],
        "getPoSEconomics": [Function],
        "getPoSRewardByEpoch": [Function],
        "getPoSRewards": [Function],
        "getPoSStatus": [Function],
        "getPoSTransactionByNumber": [Function],
        "getSkippedBlocksByEpoch": [Function],
        "getSponsorInfo": [Function],
        "getStakingBalance": [Function],
        "getStatus": [Function],
        "getStorageAt": [Function],
        "getStorageRoot": [Function],
        "getSupplyInfo": [Function],
        "getTransaction": [Function],
        "getTransactionReceipt": [Function],
        "getTxPoolNextNonce": [Function],
        "getTxPoolStatus": [Function],
        "getVoteList": [Function],
        "impersonateAccount": [Function],
        "increaseTime": [Function],
        "key": "wallet",
        "mine": [Function],
        "mineWithReferees": [Function],
        "multicall": [Function],
        "name": "Wallet Client",
        "pollingInterval": 4000,
        "prepareTransactionRequest": [Function],
        "readContract": [Function],
        "removeBlockTimestampInterval": [Function],
        "removePoolTransactions": [Function],
        "reorg": [Function],
        "request": [Function],
        "requestAddresses": [Function],
        "requestPermissions": [Function],
        "reset": [Function],
        "revert": [Function],
        "rollback": [Function],
        "sendRawTransaction": [Function],
        "sendTransaction": [Function],
        "sendUnsignedTransaction": [Function],
        "setAutoImpersonate": [Function],
        "setAutomine": [Function],
        "setBalance": [Function],
        "setBlockTimestampInterval": [Function],
        "setCoinbase": [Function],
        "setIntervalMining": [Function],
        "setNextBlockTimestamp": [Function],
        "setNonce": [Function],
        "setPivot": [Function],
        "signMessage": [Function],
        "signTransaction": [Function],
        "signTypedData": [Function],
        "simulateContract": [Function],
        "snapshot": [Function],
        "stopImpersonatingAccount": [Function],
        "switchChain": [Function],
        "traceBlock": [Function],
        "traceEpoch": [Function],
        "traceFilter": [Function],
        "traceTransaction": [Function],
        "transport": {
          "fetchOptions": undefined,
          "key": "http",
          "methods": undefined,
          "name": "HTTP JSON-RPC",
          "request": [Function],
          "retryCount": 3,
          "retryDelay": 150,
          "timeout": 10000,
          "type": "http",
          "url": "http://127.0.0.1:12537",
        },
        "type": "walletClient",
        "uninstallFilter": [Function],
        "verifyHash": [Function],
        "verifyMessage": [Function],
        "verifyTypedData": [Function],
        "waitForTransactionReceipt": [Function],
        "watchAsset": [Function],
        "watchContractEvent": [Function],
        "watchEpochNumber": [Function],
        "watchEpochs": [Function],
        "watchEvent": [Function],
        "writeContract": [Function],
      }
    `)
  })
})
