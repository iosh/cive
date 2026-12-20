import {
  AbiEncodingLengthMismatchError,
  type EncodeAbiParametersErrorType as ViemEncodeAbiParametersErrorType,
  encodeAbiParameters as viemEncodeAbiParameters,
} from 'viem'
import type { Address } from '../../accounts/types.js'
import type { ErrorType } from '../../errors/utils.js'
import type {
  AbiParameter,
  AbiParametersToPrimitiveTypes,
} from '../../types/abitype.js'
import type { Hex } from '../../types/misc.js'
import { base32AddressToHex } from '../address/base32AddressToHex.js'
import { type IsAddressErrorType, isAddress } from '../address/isAddress.js'
import {
  InvalidAddressError,
  type InvalidAddressErrorType,
} from '../errors/address.js'

export type EncodeAbiParametersReturnType = Hex

export type EncodeAbiParametersErrorType =
  | ViemEncodeAbiParametersErrorType
  | InvalidAddressErrorType
  | IsAddressErrorType
  | ErrorType

export function encodeAbiParameters<
  const params extends readonly AbiParameter[] | readonly unknown[],
>(
  params: params,
  values: params extends readonly AbiParameter[]
    ? AbiParametersToPrimitiveTypes<params>
    : never,
): EncodeAbiParametersReturnType {
  if (params.length !== values.length)
    throw new AbiEncodingLengthMismatchError({
      expectedLength: params.length as number,
      givenLength: values.length as any,
    })

  const abiParams = params as readonly AbiParameter[]
  const normalizedValues = abiParams.some(hasAddressParam)
    ? abiParams.map((param, index) =>
        convertBase32AddressesToHex(
          param,
          (values as readonly unknown[])[index],
        ),
      )
    : values

  return viemEncodeAbiParameters(abiParams, normalizedValues as never)
}

/** @internal */
export function hasAddressParam(param: AbiParameter): boolean {
  if (!param || typeof param !== 'object' || typeof param.type !== 'string')
    return false
  if (param.type === 'address') return true
  const arrayComponents = getArrayComponents(param.type)
  if (arrayComponents)
    return hasAddressParam({
      ...param,
      type: arrayComponents[1],
    } as AbiParameter)
  if (
    param.type === 'tuple' &&
    'components' in param &&
    Array.isArray(param.components)
  )
    return param.components.some(hasAddressParam)
  return false
}

function convertBase32AddressesToHex(
  param: AbiParameter,
  value: unknown,
): unknown {
  if (!hasAddressParam(param)) return value
  if (param.type === 'address') {
    if (!isAddress(value as Address))
      throw new InvalidAddressError({ address: value as Address })
    return base32AddressToHex({ address: value as Address })
  }
  const arrayComponents = getArrayComponents(param.type)
  if (arrayComponents) {
    const [length, innerType] = arrayComponents
    if (!Array.isArray(value)) return value
    if (length !== null && value.length !== length) return value
    const innerParam = { ...param, type: innerType } as AbiParameter
    return value.map((item) => convertBase32AddressesToHex(innerParam, item))
  }
  if (
    param.type === 'tuple' &&
    'components' in param &&
    Array.isArray(param.components)
  ) {
    if (typeof value !== 'object' || value === null) return value
    if (Array.isArray(value))
      return param.components.map((component, index) =>
        convertBase32AddressesToHex(component, value[index]),
      )
    const record = value as Record<string, unknown>
    const result: Record<string, unknown> = { ...record }
    for (const component of param.components) {
      if (component.name && hasAddressParam(component))
        result[component.name] = convertBase32AddressesToHex(
          component,
          record[component.name],
        )
    }
    return result
  }
  return value
}

export function getArrayComponents(
  type: string,
): [length: number | null, innerType: string] | undefined {
  const matches = type.match(/^(.*)\[(\d+)?\]$/)
  return matches
    ? // Return `null` if the array is dynamic.
      [matches[2] ? Number(matches[2]) : null, matches[1]]
    : undefined
}
