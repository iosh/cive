import {
  type DecodeAbiParametersErrorType as ViemDecodeAbiParametersErrorType,
  decodeAbiParameters as viemDecodeAbiParameters,
} from 'viem'
import type { ErrorType } from '../../errors/utils.js'
import type {
  AbiParameter,
  AbiParametersToPrimitiveTypes,
} from '../../types/abitype.js'
import type { ByteArray, Hex } from '../../types/misc.js'
import { hexAddressToBase32 } from '../address/hexAddressToBase32.js'
import { getArrayComponents, hasAddressParam } from './encodeAbiParameters.js'

export type DecodeAbiParametersReturnType<
  params extends readonly AbiParameter[] = readonly AbiParameter[],
> = AbiParametersToPrimitiveTypes<
  params extends readonly AbiParameter[] ? params : AbiParameter[]
>

export type DecodeAbiParametersErrorType =
  | ViemDecodeAbiParametersErrorType
  | ErrorType

export function decodeAbiParameters<
  const params extends readonly AbiParameter[],
>(
  params: params,
  data: ByteArray | Hex,
  /**
   * need update. this should be only pass by decode address type
   */
  networkId: number,
): DecodeAbiParametersReturnType<params> {
  const values = viemDecodeAbiParameters(
    params as readonly AbiParameter[],
    data,
  ) as unknown[]

  if (!params.some(hasAddressParam))
    return values as DecodeAbiParametersReturnType<params>

  return params.map((param, index) =>
    convertHexAddressesToBase32(param, values[index], networkId),
  ) as DecodeAbiParametersReturnType<params>
}

/** @internal */
export function convertHexAddressesToBase32(
  param: AbiParameter,
  value: unknown,
  networkId: number,
): unknown {
  if (!hasAddressParam(param)) return value
  if (param.type === 'address') {
    if (typeof value !== 'string') return value
    return hexAddressToBase32({ hexAddress: value as Hex, networkId })
  }
  const arrayComponents = getArrayComponents(param.type)
  if (arrayComponents) {
    if (!Array.isArray(value)) return value
    const innerParam = { ...param, type: arrayComponents[1] } as AbiParameter
    return value.map((item) =>
      convertHexAddressesToBase32(innerParam, item, networkId),
    )
  }
  if (
    param.type === 'tuple' &&
    'components' in param &&
    Array.isArray(param.components)
  ) {
    if (typeof value !== 'object' || value === null) return value
    if (Array.isArray(value))
      return param.components.map((component, index) =>
        convertHexAddressesToBase32(component, value[index], networkId),
      )
    const record = value as Record<string, unknown>
    const result: Record<string, unknown> = { ...record }
    for (const component of param.components) {
      if (component.name && component.name in record)
        result[component.name] = convertHexAddressesToBase32(
          component,
          record[component.name],
          networkId,
        )
    }
    return result
  }
  return value
}
