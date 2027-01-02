# cive

## 0.9.0

### Minor Changes

- ccda824: Add `traceEpoch` public action (`trace_epoch`) and `EpochTrace` / `EthLocalizedTrace` types.
- abf61bb: Fix action and type export names, and export missing actions, chains, and types.
- 134342b: Align Core Space fee history, receipt, and transaction formatting with Conflux RPC (`FeeHistory.oldestEpoch`, `TransactionReceipt.logs`/`to`/`accumulatedGasUsed`/`space`/`storageReleased`, `Transaction.yParity`, and `0x63667801`/`0x63667802` serialized prefixes).
- f0c4376: Align pending account, storage root, filter changes, log, and epoch receipts types and formatting with Conflux Core Space RPC.
- 772e2fc: Add `parseTransaction`, `serializeTransaction`, and `recoverTransactionAddress` to `cive` and `cive/utils` for offline Core Space transaction handling.
- 45b869d: Support `blockHash` and `requirePivot` for Core Space reads, epoch receipts, and signature verification, with one top-level selector per `multicall` and paired `factory` and `factoryData` options for signature verification.
- 2d6dbde: Add `watchEpochs` for ordered block hashes, plus `watchEvent` and `watchContractEvent` for live Core Space logs with reorg notifications.
- 55b59b5: Replace legacy local-node test actions with Core Space `xcfx_*` dev actions (mining, time, state overrides, impersonation, snapshots, txpool, reorg/tree-graph, and `sendUnsignedTransaction`).

### Patch Changes

- 4163a68: Allow `simulateContract`, `getLogs`, `getFilterLogs`, and `getFilterChanges` to work without a configured chain.
- 731548c: Reject characters outside the CIP-37 alphabet and handle integer network IDs from `1` through `0xffffffff` consistently.
- 56247d7: Preserve explicit fees during estimation, pass the same unsigned copy to both serializer calls when signing locally, and reject unsafe nonces, incomplete data bytes, conflicting fees and priority fees above the cap.
- 1daa896: Mark type declarations as ES modules so TypeScript catches invalid default imports from `cive` under `NodeNext`.
- 3fab458: Fix eSpace receipt statuses in `getEpochReceipts`.
- 28a7cbb: Update `localhostNode` default WebSocket URL port to `12537` and relax nullable fields (`gasUsed`, `baseFeePerGas`, `posReference`) on early/genesis block types.
- 5ff66f9: Fix log formatting to use the correct RPC fields for `logIndex` and `transactionLogIndex`.
- 0151e34: Fix transaction preparation, request field forwarding (`epochHeight`, `storageLimit`, `type`, `accessList`), gas/storage estimation without hardcoded `21000`, and chainless `multicall`/`readContract` handling.
- 54542f8: Reduce package size and clean up unused dependencies.

## 0.8.5

### Patch Changes

- df0fb2d: Fix Core Space message and hash verification.

## 0.8.4

### Patch Changes

- fdbfc83: Expose `decodeBase32Address` from `cive/utils`.

## 0.8.3

### Patch Changes

- b029e3e: Restore ESM output and TypeScript declarations.

## 0.8.2

### Patch Changes

- 77dfde1: Update dependencies.

## 0.8.1

### Patch Changes

- 14ddecc: Fied verifyTypedData import path

## 0.8.0

### Minor Changes

- 9ac4a3b: Renamed the updated methods in conflux-rust 2.4.1

## 0.7.1

### Patch Changes

- 6994600: Fixed UniversalSigValidator contract validate error
- d4e1862: Changed baseFeeMultiplier value to 1

## 0.7.0

### Minor Changes

- cca897c: Added test client and action

## 0.6.0

### Minor Changes

- d012f90: Added verifyMessage action
- d78897a: Added verifyTypedData
- 8ad9d2d: Added verifyHash

### Patch Changes

- 2bec220: Added abitype

## 0.5.0

### Minor Changes

- a1d7d29: Add multicall action

### Patch Changes

- 3c84c15: Added multicall3 contract

## 0.4.1

### Patch Changes

- f484fe1: Added wallet action to export
- 68dd2a6: Fixed EIP1193EventMap Address type

## 0.4.0

### Minor Changes

- 3f0bb14: Added websocet to client transport

### Patch Changes

- 0518000: Fixed testnet websocket endpoint

## 0.3.1

### Patch Changes

- cbd103a: Added typesVersions to package.json

## 0.3.0

### Minor Changes

- a97b4ad: Added custom function from viem
- db328b4: Updated Transport type from viem
- 201e365: Update http function from viem

### Patch Changes

- 8eab43c: Updated viem version
- ea50656: Added fallback to export

## 0.2.0

### Minor Changes

- a05940f: Added cacheTime option to getEpochNumber
- c96878b: Added waitForTransactionReceipt
- 52e83aa: Added watchEpochNumber
- c755385: Added getContractAddress

### Patch Changes

- 37fe445: Updated simulateContract and writeContract type
- 677effe: Added public action for export
- 10b6b25: Fixed contract address calculation in the getContractAddress function

## 0.1.0

### Minor Changes

- 8334e24: Removed the addressType parameter from the hexAddressToBase32 function. The function now determines the base32 address type based on the prefix of the hex address passed in (0x1, 0x8, or 0x0).
- de5928c: Added estimateContractGasAndCollateral
- 74edcd6: Added getContractEvents
- cadba6b: Added getContract

### Patch Changes

- 01d06bc: Reexported vite utils functions
- a5ccd1c: Added chain for export

## 0.0.4

### Patch Changes

- d0fb9ba: Added decodeFunctionResult for export
- 88afcee: Added decodeDeployData for export
- 3d36a78: Added encodeDeployData for export
  Added encodeEventTopics for export
  Added encodeFunctionData for export
  Added parseEventLogs for export
- 996790d: Added decodeFunctionData for export
- b56bf52: Added decodeEventLog for export

## 0.0.3

### Patch Changes

- 3f9c782: Added verifyMessage
  Fixed signTypedData address type error
  Added createContractEventFilter to publicClient
  Added readContract
  Added simulateContract
  Added writeContract to walletClient

## 0.0.2

### Patch Changes

- 8fa47c2: Added export of 'utils' functions.
