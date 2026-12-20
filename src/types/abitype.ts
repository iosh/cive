import {
  type Abi,
  type AbiError,
  type AbiEvent,
  type AbiFunction,
  type AbiParameter,
  type AbiParameterKind,
  type AbiStateMutability,
  type AbiType,
  type AbiTypeToPrimitiveType as Abitype_AbiTypeToPrimitiveType,
  type ResolvedRegister as Abitype_ResolvedRegister,
  CircularReferenceError,
  type ExtractAbiError,
  type ExtractAbiErrorNames,
  type ExtractAbiEvent,
  type ExtractAbiEventNames,
  type ExtractAbiEvents,
  type ExtractAbiFunction,
  type ExtractAbiFunctionNames,
  type ExtractAbiFunctions,
  InvalidAbiItemError,
  InvalidAbiParameterError,
  InvalidAbiParametersError,
  InvalidAbiTypeParameterError,
  InvalidFunctionModifierError,
  InvalidModifierError,
  InvalidParameterError,
  InvalidParenthesisError,
  InvalidSignatureError,
  InvalidStructSignatureError,
  type Narrow,
  type ParseAbi,
  type ParseAbiItem,
  type ParseAbiParameter,
  type ParseAbiParameters,
  type SolidityArray,
  type SolidityFixedArrayRange,
  type SolidityFixedArraySizeLookup,
  SolidityProtectedKeywordError,
  type SolidityTuple,
  type TypedData,
  type TypedDataParameter,
  type TypedDataType,
  UnknownSignatureError,
  UnknownTypeError,
  parseAbi,
  parseAbiItem,
  parseAbiParameter,
  parseAbiParameters,
} from 'abitype'
import type { Address } from '../accounts/types.js'

export {
  type Abi,
  type AbiError,
  type AbiEvent,
  type AbiFunction,
  type AbiParameter,
  type AbiParameterKind,
  type AbiStateMutability,
  type Address,
  CircularReferenceError,
  type ExtractAbiError,
  type ExtractAbiErrorNames,
  type ExtractAbiEvent,
  type ExtractAbiEventNames,
  type ExtractAbiEvents,
  type ExtractAbiFunction,
  type ExtractAbiFunctionNames,
  type ExtractAbiFunctions,
  InvalidAbiItemError,
  InvalidAbiParameterError,
  InvalidAbiParametersError,
  InvalidAbiTypeParameterError,
  InvalidFunctionModifierError,
  InvalidModifierError,
  InvalidParameterError,
  InvalidParenthesisError,
  InvalidSignatureError,
  InvalidStructSignatureError,
  type Narrow,
  type ParseAbi,
  type ParseAbiItem,
  type ParseAbiParameter,
  type ParseAbiParameters,
  SolidityProtectedKeywordError,
  type TypedData,
  type TypedDataParameter,
  UnknownSignatureError,
  UnknownTypeError,
  parseAbi,
  parseAbiItem,
  parseAbiParameter,
  parseAbiParameters,
}

export type ResolvedRegister = Omit<
  Abitype_ResolvedRegister,
  'addressType' | 'AddressType'
> & {
  /** TypeScript type to use for `address` values */
  addressType: Address
  /** @deprecated Use `addressType` instead */
  AddressType: Address
}

export type TypedDataDomain = {
  chainId?: number | undefined
  name?: string | undefined
  salt?: ResolvedRegister['bytesType']['outputs'] | undefined
  verifyingContract?: Address | undefined
  version?: string | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////
// Internal Type Helpers

type Error<messages extends string | string[]> = messages extends string
  ? [`Error: ${messages}`]
  : {
      [key in keyof messages]: messages[key] extends infer message extends
        string
        ? `Error: ${message}`
        : never
    }

type Merge<object1, object2> = Omit<object1, keyof object2> & object2

type Pretty<type> = { [key in keyof type]: type[key] } & unknown

type Tuple<type, size extends number> = size extends size
  ? number extends size
    ? type[]
    : _TupleOf<type, size, []>
  : never

type _TupleOf<
  length,
  size extends number,
  acc extends readonly unknown[],
> = acc['length'] extends size
  ? acc
  : _TupleOf<length, size, readonly [length, ...acc]>

////////////////////////////////////////////////////////////////////////////////////////////////////
// Conflux Address-Isolated ABI Primitive Type Mapping

/**
 * Converts {@link AbiType} to corresponding TypeScript primitive type,
 * mapping Solidity `address` and `function` to Conflux Base32 {@link Address}
 * without globally mutating `abitype`'s `Register`.
 */
export type AbiTypeToPrimitiveType<
  abiType extends AbiType,
  abiParameterKind extends AbiParameterKind = AbiParameterKind,
> = abiType extends 'address'
  ? Address
  : abiType extends 'function'
    ? `${Address}${string}`
    : Abitype_AbiTypeToPrimitiveType<abiType, abiParameterKind>

type AbiBasicType = Exclude<AbiType, SolidityTuple | SolidityArray>

/**
 * Converts {@link AbiParameter} to corresponding TypeScript primitive type.
 */
export type AbiParameterToPrimitiveType<
  abiParameter extends AbiParameter | { name: string; type: unknown },
  abiParameterKind extends AbiParameterKind = AbiParameterKind,
> = abiParameter['type'] extends AbiBasicType
  ? AbiTypeToPrimitiveType<abiParameter['type'], abiParameterKind>
  : abiParameter extends {
        type: SolidityTuple
        components: infer components extends readonly AbiParameter[]
      }
    ? AbiComponentsToPrimitiveType<components, abiParameterKind>
    : MaybeExtractArrayParameterType<abiParameter['type']> extends [
          infer head extends string,
          infer size,
        ]
      ? AbiArrayToPrimitiveType<abiParameter, abiParameterKind, head, size>
      : ResolvedRegister['strictAbiType'] extends true
        ? Error<`Unknown type '${abiParameter['type'] & string}'.`>
        : abiParameter extends { components: Error<string> }
          ? abiParameter['components']
          : unknown

type AbiComponentsToPrimitiveType<
  components extends readonly AbiParameter[],
  abiParameterKind extends AbiParameterKind,
> = components extends readonly []
  ? []
  : components[number]['name'] extends Exclude<
        components[number]['name'] & string,
        undefined | ''
      >
    ? {
        [component in components[number] as component['name'] & {}]: AbiParameterToPrimitiveType<
          component,
          abiParameterKind
        >
      }
    : {
        [key in keyof components]: AbiParameterToPrimitiveType<
          components[key],
          abiParameterKind
        >
      }

type MaybeExtractArrayParameterType<type> =
  type extends `${infer head}[${'' | `${SolidityFixedArrayRange}`}]`
    ? type extends `${head}[${infer size}]`
      ? [head, size]
      : undefined
    : undefined

type AbiArrayToPrimitiveType<
  abiParameter extends AbiParameter | { name: string; type: unknown },
  abiParameterKind extends AbiParameterKind,
  head extends string,
  size,
> = size extends keyof SolidityFixedArraySizeLookup
  ? Tuple<
      AbiParameterToPrimitiveType<
        Merge<abiParameter, { type: head }>,
        abiParameterKind
      >,
      SolidityFixedArraySizeLookup[size]
    >
  : readonly AbiParameterToPrimitiveType<
      Merge<abiParameter, { type: head }>,
      abiParameterKind
    >[]

/**
 * Converts array of {@link AbiParameter} to corresponding TypeScript primitive types.
 */
export type AbiParametersToPrimitiveTypes<
  abiParameters extends readonly AbiParameter[],
  abiParameterKind extends AbiParameterKind = AbiParameterKind,
> = Pretty<{
  [key in keyof abiParameters]: AbiParameterToPrimitiveType<
    abiParameters[key],
    abiParameterKind
  >
}>

/**
 * Converts {@link typedData} to corresponding TypeScript primitive types.
 */
export type TypedDataToPrimitiveTypes<
  typedData extends TypedData,
  abiParameterKind extends AbiParameterKind = AbiParameterKind,
  keyReferences extends { [_: string]: unknown } | unknown = unknown,
> = {
  [key in keyof typedData]: {
    [key2 in typedData[key][number] as key2['name']]: key2['type'] extends key
      ? Error<`Cannot convert self-referencing struct '${key2['type']}' to primitive type.`>
      : key2['type'] extends keyof typedData
        ? key2['type'] extends keyof keyReferences
          ? Error<`Circular reference detected. '${key2['type']}' is a circular reference.`>
          : TypedDataToPrimitiveTypes<
              Exclude<typedData, key>,
              abiParameterKind,
              keyReferences & { [_ in key2['type'] | key]: true }
            >[key2['type']]
        : key2['type'] extends `${infer type extends keyof typedData &
              string}[${infer tail}]`
          ? AbiParameterToPrimitiveType<
              {
                name: key2['name']
                type: `tuple[${tail}]`
                components: _TypedDataParametersToAbiParameters<
                  typedData[type],
                  typedData,
                  keyReferences & { [_ in type | key]: true }
                >
              },
              abiParameterKind
            >
          : key2['type'] extends TypedDataType
            ? AbiParameterToPrimitiveType<key2, abiParameterKind>
            : Error<`Cannot convert unknown type '${key2['type']}' to primitive type.`>
  }
} & unknown

type _TypedDataParametersToAbiParameters<
  typedDataParameters extends readonly TypedDataParameter[],
  typedData extends TypedData,
  keyReferences extends { [_: string]: unknown } | unknown = unknown,
> = {
  [key in keyof typedDataParameters]: typedDataParameters[key] extends infer typedDataParameter extends
    {
      name: string
      type: unknown
    }
    ? typedDataParameter['type'] extends keyof typedData & string
      ? {
          name: typedDataParameter['name']
          type: 'tuple'
          components: typedDataParameter['type'] extends keyof keyReferences
            ? Error<`Circular reference detected. '${typedDataParameter['type']}' is a circular reference.`>
            : _TypedDataParametersToAbiParameters<
                typedData[typedDataParameter['type']],
                typedData,
                keyReferences & { [_ in typedDataParameter['type']]: true }
              >
        }
      : typedDataParameter['type'] extends `${infer type extends
            keyof typedData & string}[${infer tail}]`
        ? {
            name: typedDataParameter['name']
            type: `tuple[${tail}]`
            components: type extends keyof keyReferences
              ? Error<`Circular reference detected. '${typedDataParameter['type']}' is a circular reference.`>
              : _TypedDataParametersToAbiParameters<
                  typedData[type],
                  typedData,
                  keyReferences & { [_ in type]: true }
                >
          }
        : typedDataParameter
    : never
}
