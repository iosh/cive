import type { ErrorType } from '../errors/utils.js'
import type { MaybePromise } from '../types/utils.js'

type Callback = ((...args: any[]) => any) | undefined
type Callbacks = Record<string, Callback>

export type ObserveErrorType = ErrorType

type Observer = {
  listeners: Set<Callbacks>
  cleanup?: (() => void) | undefined
}

const observers = new Map<string, Observer>()

type EmitFunction<callbacks extends Callbacks> = (
  emit: callbacks,
  stop: (error: Error) => void,
) => MaybePromise<void | (() => void)>

/**
 * @description Sets up an observer for a given function. If another function
 * is set up under the same observer id, the function will only be called once
 * for both instances of the observer.
 */
export function observe<callbacks extends Callbacks>(
  observerId: string,
  callbacks: callbacks,
  fn: EmitFunction<callbacks>,
) {
  const observer: Observer = observers.get(observerId) ?? {
    listeners: new Set(),
  }
  const { listeners } = observer
  listeners.add(callbacks)
  const emit = {} as callbacks

  const stop = (error?: Error) => {
    if (observers.get(observerId) !== observer) return
    observers.delete(observerId)
    observer.cleanup?.()
    if (error) emit.onError?.(error)
    listeners.clear()
  }

  const unwatch = () => {
    if (listeners.delete(callbacks) && !listeners.size) stop()
  }

  if (observers.has(observerId)) return unwatch
  observers.set(observerId, observer)

  function notify(listener: Callbacks, key: string, args: unknown[]) {
    if (!listeners.has(listener)) return
    const onError = (error: unknown) => {
      if (key !== 'onError') notify(listener, 'onError', [error])
    }
    try {
      const result = listener[key]?.(...args)
      if (result instanceof Promise) result.catch(onError)
    } catch (error) {
      onError(error)
    }
  }

  for (const key in callbacks) {
    emit[key] = ((...args: unknown[]) => {
      for (const listener of [...listeners]) notify(listener, key, args)
    }) as callbacks[Extract<keyof callbacks, string>]
  }

  const setCleanup = (cleanup: void | (() => void)) => {
    if (!cleanup) return
    if (!listeners.size) cleanup()
    else observer.cleanup = cleanup
  }
  try {
    const cleanup = fn(emit, stop)
    if (cleanup instanceof Promise) cleanup.then(setCleanup, stop)
    else setCleanup(cleanup)
  } catch (error) {
    stop()
    throw error
  }

  return unwatch
}
