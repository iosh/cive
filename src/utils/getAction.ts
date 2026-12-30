import { getAction as viemGetAction } from 'viem/utils'
import type { Client } from '../clients/createClient.js'

/**
 * Retrieves and returns an action from the client (if exists), and falls
 * back to the tree-shakable action.
 *
 * Useful for extracting overridden actions from a client (ie. if a consumer
 * wants to override the `sendTransaction` implementation).
 */
export function getAction<params extends {} | undefined, returnType extends {}>(
  client: Client,
  action: (_: any, params: params) => returnType,
  // Some minifiers drop `Function.prototype.name` or can change function
  // names so that getting the name by reflection through `action.name` will
  // not work.
  name: string,
): (params: params) => returnType {
  return viemGetAction(client as any, action, name)
}
