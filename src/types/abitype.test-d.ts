import type { AbiParameterToPrimitiveType as UpstreamAbiParameterToPrimitiveType } from 'abitype'
import { assertType, expectTypeOf, test } from 'vitest'
import type { Address } from '../accounts/types.js'
import type {
  AbiParameterToPrimitiveType,
  AbiParametersToPrimitiveTypes,
  ParseAbi,
  TypedDataDomain,
  TypedDataToPrimitiveTypes,
} from './abitype.js'
import type {
  ContractEventArgsFromTopics,
  MaybeExtractEventArgsFromAbi,
} from './contract.js'

test('decodes non-indexed addresses without accepting them as topic filters', () => {
  type Events = ParseAbi<['event Paused(address account)']>
  type Decoded = ContractEventArgsFromTopics<Events, 'Paused'>
  type Filter = MaybeExtractEventArgsFromAbi<Events, 'Paused'>

  expectTypeOf<Decoded>().toEqualTypeOf<{ account: Address }>()
  expectTypeOf<Decoded>().not.toExtend<Filter>()
})

test('maps address to Conflux Base32 Address without polluting upstream abitype', () => {
  type CiveAddress = AbiParameterToPrimitiveType<{ type: 'address' }>
  type UpstreamAddress = UpstreamAbiParameterToPrimitiveType<{
    type: 'address'
  }>
  type Bytes32 = AbiParameterToPrimitiveType<{ type: 'bytes32' }>

  assertType<CiveAddress>('cfx:aak2rra2njvd77ezwjvx04kkds9fzagfe6ku8scz91')
  // @ts-expect-error 0x hex address is not a Conflux Base32 Address
  assertType<CiveAddress>('0x0000000000000000000000000000000000000000')

  // Upstream abitype / viem remains 0x hex address
  assertType<UpstreamAddress>('0x0000000000000000000000000000000000000000')
  // @ts-expect-error Conflux Base32 address is not an upstream abitype hex Address
  assertType<UpstreamAddress>('cfx:aak2rra2njvd77ezwjvx04kkds9fzagfe6ku8scz91')

  // bytes32 remains 0x hex and is not mis-mapped to Base32 Address
  assertType<Bytes32>(
    '0x0000000000000000000000000000000000000000000000000000000000000000',
  )
})

test('maps nested tuples, arrays, and typedData with Conflux Base32 Address', () => {
  type Params = AbiParametersToPrimitiveTypes<
    [
      { name: 'recipients'; type: 'address[2]' },
      {
        name: 'order'
        type: 'tuple'
        components: [
          { name: 'owner'; type: 'address' },
          { name: 'hash'; type: 'bytes32' },
          { name: 'amount'; type: 'uint256' },
        ]
      },
    ]
  >

  const params = {} as Params
  assertType<readonly [Address, Address]>(params[0])
  assertType<Address>(params[1].owner)
  assertType<`0x${string}`>(params[1].hash)
  assertType<bigint>(params[1].amount)

  type Domain = TypedDataDomain
  const domain = {} as Domain
  assertType<Address | undefined>(domain.verifyingContract)

  type TypedDataResult = TypedDataToPrimitiveTypes<{
    Mail: [
      { name: 'from'; type: 'address' },
      { name: 'digest'; type: 'bytes32' },
    ]
  }>
  const mail = {} as TypedDataResult['Mail']
  assertType<Address>(mail.from)
  assertType<`0x${string}`>(mail.digest)
})
