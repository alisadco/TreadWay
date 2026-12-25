import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import useAutosave from './useAutosave'

beforeEach(() => vi.useFakeTimers())
afterEach(() => { cleanup(); vi.useRealTimers() })

const later = () => act(() => vi.advanceTimersByTimeAsync(600))
const start = (key, save = vi.fn(), onError = vi.fn()) => {
  const hook = renderHook((props) => useAutosave(props.key2, save, onError), { initialProps: { key2: key } })
  return { save, onError, edit: (key2) => hook.rerender({ key2 }), close: hook.unmount, tools: hook.result }
}

it('does not save what was only loaded', async () => {
  const { save, edit } = start(null)
  edit('loaded')
  await later()
  expect(save).not.toHaveBeenCalled()
})

it('saves once after typing stops', async () => {
  const { save, edit } = start('a')
  edit('ab')
  edit('abc')
  expect(save).not.toHaveBeenCalled()
  await later()
  expect(save).toHaveBeenCalledTimes(1)
})

it('saves right away when the screen closes', async () => {
  const { save, edit, close } = start('a')
  edit('b')
  close()
  await later()
  expect(save).toHaveBeenCalledTimes(1)
})

it('reports a failed save and tries again on the next change', async () => {
  const save = vi.fn().mockRejectedValueOnce(new Error('offline'))
  const { edit, onError } = start('a', save)
  edit('b')
  await later()
  expect(onError).toHaveBeenCalledWith(new Error('offline'))
  edit('a') // even going back to the start is saved, since the server may have either
  await later()
  expect(save).toHaveBeenCalledTimes(2)
})

it('can be flushed early or cancelled', async () => {
  const { save, edit, close, tools } = start('a')
  edit('b')
  await act(() => tools.current.flush())
  expect(save).toHaveBeenCalledTimes(1)
  edit('c')
  tools.current.cancel()
  close()
  await later()
  expect(save).toHaveBeenCalledTimes(1)
})
