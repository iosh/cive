import type { Client } from '../../clients/createClient.js'
import type { Transport } from '../../clients/transports/createTransport.js'
import type { ErrorType } from '../../errors/utils.js'
import type { Chain } from '../../types/chain.js'
import type { SignableMessage } from '../../types/misc.js'
import type { Prettify, UnionOmit } from '../../types/utils.js'
import { getAction } from '../../utils/getAction.js'
import { type HashMessageErrorType, hashMessage } from '../../utils/index.js'
import {
  type VerifyHashErrorType,
  type VerifyHashParameters,
  verifyHash,
} from './verifyHash.js'

export type VerifyMessageParameters = Prettify<
  UnionOmit<VerifyHashParameters, 'hash'> & { message: SignableMessage }
>

export type VerifyMessageReturnType = boolean

export type VerifyMessageErrorType =
  | HashMessageErrorType
  | VerifyHashErrorType
  | ErrorType

export async function verifyMessage<chain extends Chain | undefined>(
  client: Client<Transport, chain>,
  { message, ...parameters }: VerifyMessageParameters,
): Promise<VerifyMessageReturnType> {
  const hash = hashMessage(message)
  return getAction(
    client,
    verifyHash,
    'verifyHash',
  )({
    ...parameters,
    hash,
  })
}
