import {
  type DecodeEventLogErrorType as ViemDecodeEventLogErrorType,
  type DecodeEventLogParameters as ViemDecodeEventLogParameters,
  toEventSelector,
  decodeEventLog as viemDecodeEventLog,
} from 'viem'
import { formatAbiItem } from 'viem/utils'
import type { ErrorType } from '../../errors/utils.js'
import type { Abi, AbiEvent } from '../../types/abitype.js'
import type {
  ContractEventArgsFromTopics,
  ContractEventName,
  EventDefinition,
} from '../../types/contract.js'
import type { Hex } from '../../types/misc.js'
import type {
  IsNarrowable,
  Prettify,
  UnionEvaluate,
} from '../../types/utils.js'
import { convertHexAddressesToBase32 } from './decodeAbiParameters.js'
import { hasAddressParam } from './encodeAbiParameters.js'

export type DecodeEventLogParameters<
  abi extends Abi | readonly unknown[] = Abi,
  eventName extends ContractEventName<abi> | undefined = ContractEventName<abi>,
  topics extends Hex[] = Hex[],
  data extends Hex | undefined = undefined,
  strict extends boolean = true,
> = {
  abi: abi
  data?: data | undefined
  eventName?: eventName | ContractEventName<abi> | undefined
  strict?: strict | boolean | undefined
  topics: [signature: Hex, ...args: topics] | []
} & {
  /**
   * need update. this should be only pass by decode address type
   */
  networkId: number
}

export type DecodeEventLogReturnType<
  abi extends Abi | readonly unknown[] = Abi,
  eventName extends ContractEventName<abi> | undefined = ContractEventName<abi>,
  topics extends Hex[] = Hex[],
  data extends Hex | undefined = undefined,
  strict extends boolean = true,
  ///
  allEventNames extends
    ContractEventName<abi> = eventName extends ContractEventName<abi>
    ? eventName
    : ContractEventName<abi>,
> = IsNarrowable<abi, Abi> extends true
  ? {
      [name in allEventNames]: Prettify<
        {
          eventName: name
        } & UnionEvaluate<
          ContractEventArgsFromTopics<abi, name, strict> extends infer allArgs
            ? topics extends readonly []
              ? data extends undefined
                ? { args?: undefined }
                : { args?: allArgs | undefined }
              : { args: allArgs }
            : never
        >
      >
    }[allEventNames]
  : {
      eventName: eventName
      args: readonly unknown[] | undefined
    }

export type DecodeEventLogErrorType = ViemDecodeEventLogErrorType | ErrorType

export function decodeEventLog<
  const abi extends Abi | readonly unknown[],
  eventName extends ContractEventName<abi> | undefined = undefined,
  topics extends Hex[] = Hex[],
  data extends Hex | undefined = undefined,
  strict extends boolean = true,
>(
  parameters: DecodeEventLogParameters<abi, eventName, topics, data, strict>,
): DecodeEventLogReturnType<abi, eventName, topics, data, strict> {
  const { abi, data, eventName, strict, topics, networkId } =
    parameters as DecodeEventLogParameters

  const decoded = viemDecodeEventLog({
    abi,
    data,
    eventName,
    strict,
    topics,
  } as ViemDecodeEventLogParameters)

  if (!decoded.args)
    return decoded as unknown as DecodeEventLogReturnType<
      abi,
      eventName,
      topics,
      data,
      strict
    >

  const abiItem = findDecodedEventAbiItem(abi as Abi, {
    args: decoded.args,
    eventName: decoded.eventName,
    topics,
  })
  if (!abiItem?.inputs?.some(hasAddressParam))
    return decoded as unknown as DecodeEventLogReturnType<
      abi,
      eventName,
      topics,
      data,
      strict
    >

  const { inputs } = abiItem
  const args = Array.isArray(decoded.args)
    ? (() => {
        const result = [...decoded.args]
        for (let i = 0; i < result.length; i++) {
          if (i in decoded.args && inputs[i])
            result[i] = convertHexAddressesToBase32(
              inputs[i],
              result[i],
              networkId,
            )
        }
        return result
      })()
    : (() => {
        const record = decoded.args as unknown as Record<string, unknown>
        const result: Record<string, unknown> = { ...record }
        for (const input of inputs) {
          if (input.name && input.name in record)
            result[input.name] = convertHexAddressesToBase32(
              input,
              record[input.name],
              networkId,
            )
        }
        return result
      })()

  return {
    ...decoded,
    args,
  } as unknown as DecodeEventLogReturnType<abi, eventName, topics, data, strict>
}

const eventsBySelectorCache = /*#__PURE__*/ new WeakMap<
  Abi,
  { abi: readonly Abi[number][]; items: Map<Hex, AbiEvent[]> }
>()

function getEventsBySelector(abi: Abi): Map<Hex, AbiEvent[]> {
  const cached = eventsBySelectorCache.get(abi)
  if (
    cached &&
    cached.abi.length === abi.length &&
    cached.abi.every((item, i) => item === abi[i])
  )
    return cached.items

  const items = new Map<Hex, AbiEvent[]>()
  for (const item of abi) {
    if (item.type !== 'event' || !('name' in item) || item.anonymous) continue
    const selector = toEventSelector(formatAbiItem(item) as EventDefinition)
    const list = items.get(selector)
    if (list) list.push(item)
    else items.set(selector, [item])
  }
  eventsBySelectorCache.set(abi, { abi: [...abi], items })
  return items
}

function findDecodedEventAbiItem(
  abi: Abi,
  {
    args,
    eventName,
    topics,
  }: {
    args: unknown
    eventName: string | undefined
    topics: readonly Hex[]
  },
): AbiEvent | undefined {
  const signature = topics[0]?.toLowerCase() as Hex | undefined
  if (signature) {
    const bySelector = getEventsBySelector(abi).get(signature) ?? []
    if (bySelector.length === 1) return bySelector[0]
    if (bySelector.length > 1) {
      const topicArgCount = topics.length - 1
      return (
        bySelector.find((x) => {
          const indexedCount =
            x.inputs?.filter((input) => input.indexed).length ?? 0
          if (indexedCount !== topicArgCount) return false
          if (!Array.isArray(args) && typeof args === 'object' && args !== null)
            return Object.keys(args).every((k) =>
              x.inputs?.some((input) => input.name === k),
            )
          return true
        }) ?? bySelector[0]
      )
    }
  }

  return abi.find(
    (x): x is AbiEvent =>
      x.type === 'event' &&
      x.anonymous === true &&
      x.name === eventName &&
      (x.inputs?.filter((input) => input.indexed).length ?? 0) ===
        topics.length,
  )
}
