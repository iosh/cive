import { AbiEventNotFoundError, type AbiEventNotFoundErrorType } from 'viem'
import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { Abi, AbiEvent, Address } from '../../types/abitype.js'
import type { Chain } from '../../types/chain.js'
import type {
  ContractEventName,
  MaybeExtractEventArgsFromAbi,
} from '../../types/contract.js'
import { isArgOfType } from '../../utils/abi/getAbiItem.js'
import { getAction } from '../../utils/getAction.js'
import type { GetContractEventsReturnType } from './getContractEvents.js'
import {
  type WatchEventErrorType,
  type WatchEventOptions,
  type WatchEventParameters,
  type WatchEventReturnType,
  watchEvent,
} from './watchEvent.js'

export type WatchContractEventParameters<
  abi extends Abi | readonly unknown[] = Abi,
  eventName extends ContractEventName<abi> | undefined =
    | ContractEventName<abi>
    | undefined,
  strict extends boolean | undefined = undefined,
  transport extends Transport = Transport,
> = {
  abi: abi
  address?: Address | Address[] | undefined
  eventName?: eventName | undefined
  args?: MaybeExtractEventArgsFromAbi<abi, eventName> | undefined
  strict?: strict | undefined
} & WatchEventOptions<
  GetContractEventsReturnType<abi, eventName, strict>,
  transport
>

export type WatchContractEventReturnType = WatchEventReturnType
export type WatchContractEventErrorType =
  | AbiEventNotFoundErrorType
  | WatchEventErrorType

export function watchContractEvent<
  transport extends Transport,
  chain extends Chain | undefined,
  const abi extends Abi | readonly unknown[],
  eventName extends ContractEventName<abi> | undefined = undefined,
  strict extends boolean | undefined = undefined,
>(
  client: Client<transport, chain>,
  parameters: WatchContractEventParameters<abi, eventName, strict, transport>,
): WatchContractEventReturnType {
  const { abi, eventName, args, ...options } = parameters
  let events = (abi as Abi).filter(
    (item): item is AbiEvent =>
      item.type === 'event' &&
      (eventName === undefined ? !item.anonymous : item.name === eventName),
  )
  if (!events.length) throw new AbiEventNotFoundError(eventName)

  if (events.length > 1 && args && Object.keys(args).length) {
    events = events.filter((event) => matchesEventArgs(event, args))
    if (events.length !== 1)
      throw new Error(
        `Cannot identify a single overload of "${eventName}" from the indexed arguments. Narrow the ABI to one event.`,
      )
  }
  const event = events.length === 1 ? events[0] : undefined

  return getAction(
    client,
    watchEvent,
    'watchEvent',
  )({
    ...options,
    ...(event ? { event, args } : { events }),
  } as WatchEventParameters<AbiEvent, readonly AbiEvent[], boolean, transport>)
}

function matchesEventArgs(event: AbiEvent, args: object) {
  const indexed = event.inputs.filter((input) => input.indexed)
  return Object.entries(args).every(([key, value]) => {
    const input = Array.isArray(args)
      ? indexed[Number(key)]
      : indexed.find((param) => param.name === key)
    if (!input) return false
    if (value === null || value === undefined) return true
    return Array.isArray(value)
      ? value.every((item) => isArgOfType(item, input))
      : isArgOfType(value, input)
  })
}
