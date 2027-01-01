export const NET_ID_LIMIT = 0xffffffff

export function isValidNetworkId(networkId: string | number) {
  let id = networkId

  if (typeof id === 'string') {
    if (!/^[1-9]\d*$/.test(id)) return false

    id = Number(id)
  }

  return Number.isInteger(id) && id > 0 && id <= NET_ID_LIMIT
}
