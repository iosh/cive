import type { ErrorType } from '../errors/utils.js'

type PollOptions<data> = {
  // Whether or not to emit when the polling starts.
  emitOnBegin?: boolean | undefined
  // The initial wait time (in ms) before polling.
  initialWaitTime?: ((data: data | void) => Promise<number>) | undefined
  // The interval (in ms).
  interval: number
}

export type PollErrorType = ErrorType

/**
 * @description Polls a function at a specified interval.
 */
export function poll<data>(
  fn: ({ unpoll }: { unpoll: () => void }) => Promise<data | void>,
  { emitOnBegin, initialWaitTime, interval }: PollOptions<data>,
) {
  let active = true
  let timer: ReturnType<typeof setTimeout> | undefined

  const unpoll = () => {
    active = false
    clearTimeout(timer)
  }

  const watch = async (initial = false) => {
    const data = !initial || emitOnBegin ? await fn({ unpoll }) : undefined
    if (!active) return
    const delay =
      initial && initialWaitTime ? await initialWaitTime(data) : interval
    if (active) timer = setTimeout(watch, delay)
  }
  watch(true)

  return unpoll
}
