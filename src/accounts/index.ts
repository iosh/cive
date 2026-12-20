// biome-ignore lint/performance/noBarrelFile: entrypoint module
export {
  HDKey,
  czech,
  english,
  french,
  generateMnemonic,
  type GeneratePrivateKeyErrorType,
  generatePrivateKey,
  italian,
  japanese,
  korean,
  type PrivateKeyToAccountErrorType,
  simplifiedChinese,
  spanish,
  traditionalChinese,
} from 'viem/accounts'

export {
  type HDKeyToAccountErrorType,
  hdKeyToAccount,
} from './hdKeyToAccount.js'

export {
  type MnemonicToAccountErrorType,
  mnemonicToAccount,
} from './mnemonicToAccount.js'

export { privateKeyToAccount } from './privateKeyToAccount.js'

export { type ToAccountErrorType, toAccount } from './toAccount.js'

export type {
  Account,
  AccountSource,
  CustomSource,
  HDOptions,
  JsonRpcAccount,
  LocalAccount,
  HDAccount,
  PrivateKeyAccount,
} from './types.js'
export {
  type SignErrorType,
  type SignParameters,
  type SignReturnType,
  sign,
} from './utils/sign.js'

export { serializeSignature } from '../utils/signature/serializeSignature.js'

export {
  type SignMessageErrorType,
  type SignMessageParameters,
  type SignMessageReturnType,
  signMessage,
} from './utils/signMessage.js'

export {
  type SignTransactionParameters,
  type SignTransactionReturnType,
  signTransaction,
} from './utils/signTransaction.js'
export {
  type SignTypedDataErrorType,
  type SignTypedDataParameters,
  type SignTypedDataReturnType,
  signTypedData,
} from './utils/signTypedData.js'
export {
  type ParseAccountErrorType,
  parseAccount,
} from './utils/parseAccount.js'
export {
  type PublicKeyToAddressErrorType,
  publicKeyToAddress,
} from './utils/publicKeyToAddress.js'
export {
  type PrivateKeyToAddressErrorType,
  privateKeyToAddress,
} from './utils/privateKeyToAddress.js'
