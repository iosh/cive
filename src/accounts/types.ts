import type { HDKey } from 'viem/accounts'
import type {
  mainNetworkIdType,
  testNetworkIdType,
} from '../constants/networkId.js'
import type {
  mainNetworkNameType as MainnetNameType,
  otherNetworkNameType as PrivatenetNameType,
  testNetworkNameType as TestnetNameType,
} from '../constants/networkName.js'
import type { TypedData } from '../types/abitype.js'
import type { Hex, SignableMessage } from '../types/misc.js'
import type { TypedDataDefinition } from '../types/typedData.js'
import type { OneOf, Prettify } from '../types/utils.js'
import type {
  SerializeTransactionFn,
  serializeTransaction,
} from '../utils/transaction/serializeTransaction.js'

///////////////////////////////////////////////////////////////////////////////////////////////////
// Addresses
///////////////////////////////////////////////////////////////////////////////////////////////////

export type NetworkNameType =
  | MainnetNameType
  | TestnetNameType
  | `${PrivatenetNameType}${number}`

export type AddressUserType = 'user'
export type AddressContractType = 'contract'
export type AddressBuiltinType = 'builtin'
export type AddressNullType = 'null'

export type AddressType =
  | AddressUserType
  | AddressContractType
  | AddressBuiltinType
  | AddressNullType

/**
 * Maps a Conflux `networkId` to its CIP-37 prefix:
 * - `1029` → `'cfx'` / `'CFX'`
 * - `1` → `'cfxtest'` / `'CFXTEST'`
 * - other literal → `'net<id>'` / `'NET<id>'`
 * - `undefined` or wide `number` → union of all three prefixes
 */
type ResolveNetworkName<
  TNetworkId extends number | undefined,
  TMain extends string,
  TTest extends string,
  TPrivate extends string,
> = TNetworkId extends number
  ? number extends TNetworkId
    ? TMain | TTest | `${TPrivate}${number}`
    : TNetworkId extends mainNetworkIdType
      ? TMain
      : TNetworkId extends testNetworkIdType
        ? TTest
        : `${TPrivate}${TNetworkId}`
  : TMain | TTest | `${TPrivate}${number}`

type NetworkName<TNetworkId extends number | undefined = undefined> =
  ResolveNetworkName<
    TNetworkId,
    MainnetNameType,
    TestnetNameType,
    PrivatenetNameType
  >

type UpperNetworkName<TNetworkId extends number | undefined = undefined> =
  ResolveNetworkName<
    TNetworkId,
    Uppercase<MainnetNameType>,
    Uppercase<TestnetNameType>,
    Uppercase<PrivatenetNameType>
  >

type VerboseAddress<
  TNetworkId extends number | undefined = undefined,
  TAddressType extends AddressType | undefined = undefined,
> = `${UpperNetworkName<TNetworkId>}:TYPE.${Uppercase<
  TAddressType extends AddressType ? TAddressType : AddressType
>}:${string}`

type CompactAddress<TNetworkId extends number | undefined = undefined> =
  `${NetworkName<TNetworkId>}:${string}`

/**
 * Conflux Base32 (CIP-37) address.
 *
 * @example
 * Address                         // 'cfx:...' | 'CFX:...' | 'cfxtest:...' | ...
 * Address<1029>                   // 'cfx:...' | 'CFX:...'
 * Address<1029, 'user', true>     // 'CFX:TYPE.USER:...'
 * Address<1029, undefined, false> // 'cfx:...'
 */
export type Address<
  TNetworkId extends number | undefined = undefined,
  TAddressType extends AddressType | undefined = undefined,
  TVerbose extends boolean | undefined = undefined,
> = TVerbose extends true
  ? VerboseAddress<TNetworkId, TAddressType>
  : TVerbose extends false
    ? CompactAddress<TNetworkId>
    : [TAddressType] extends [undefined]
      ? CompactAddress<TNetworkId> | `${UpperNetworkName<TNetworkId>}:${string}`
      : VerboseAddress<TNetworkId, TAddressType> | CompactAddress<TNetworkId>

export type HexAddress = `0x${string}`

///////////////////////////////////////////////////////////////////////////////////////////////////
// Sources
///////////////////////////////////////////////////////////////////////////////////////////////////

export type AccountSource = Address | CustomSource

export type CustomSource = AccountMethods<SerializeTransactionFn> & {
  address: Address
}

type AccountMethods<defaultSerializer extends SerializeTransactionFn> = {
  signMessage: ({ message }: { message: SignableMessage }) => Promise<Hex>
  signTransaction: <
    serializer extends
      | SerializeTransactionFn
      | defaultSerializer = defaultSerializer,
    transaction extends Parameters<serializer>[0] = Parameters<serializer>[0],
  >(
    transaction: transaction,
    args?:
      | {
          serializer?: serializer | undefined
        }
      | undefined,
  ) => Promise<Hex>
  signTypedData: <
    const typedData extends TypedData | Record<string, unknown>,
    primaryType extends keyof typedData | 'CIP23Domain' = keyof typedData,
  >(
    typedDataDefinition: TypedDataDefinition<typedData, primaryType>,
  ) => Promise<Hex>
}

///////////////////////////////////////////////////////////////////////////////////////////////////
// Accounts
///////////////////////////////////////////////////////////////////////////////////////////////////

export type Account<TAddress extends Address = Address> = OneOf<
  JsonRpcAccount<TAddress> | LocalAccount<string, TAddress>
>

export type JsonRpcAccount<TAddress extends Address = Address> = {
  address: TAddress
  type: 'json-rpc'
}

export type LocalAccount<
  TSource extends string = string,
  TAddress extends Address = Address,
> = Prettify<
  // Built-in signers copy readonly lists. Custom signers may need writable ones.
  AccountMethods<
    TSource extends 'privateKey' | 'hd'
      ? typeof serializeTransaction
      : SerializeTransactionFn
  > & {
    address: TAddress
    publicKey: Hex
    source: TSource
    type: 'local'
  }
>

export type HDAccount<TAddress extends Address = Address> = Prettify<
  LocalAccount<'hd', TAddress> & {
    getHdKey(): HDKey
  }
>

export type HDOptions = {
  networkId: number
  verbose?: boolean | undefined
} & (
  | {
      /** The account index to use in the path (`"m/44'/503'/${accountIndex}'/0/0"`). */
      accountIndex?: number | undefined
      /** The address index to use in the path (`"m/44'/503'/0'/0/${addressIndex}"`). */
      addressIndex?: number | undefined
      /** The change index to use in the path (`"m/44'/503'/0'/${changeIndex}/0"`). */
      changeIndex?: number | undefined
      path?: undefined
    }
  | {
      accountIndex?: undefined
      addressIndex?: undefined
      changeIndex?: undefined
      /** The HD path. */
      path: `m/44'/503'/${string}`
    }
)

export type PrivateKeyAccount<TAddress extends Address = Address> =
  LocalAccount<'privateKey', TAddress>
