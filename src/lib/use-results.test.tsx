import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const server = vi.hoisted(() => ({loadResults: vi.fn(), saveResult: vi.fn()}))
vi.mock('./progress.functions', () => server)

import { useResults } from './use-results'

describe('lesson completion storage', () => {
  beforeEach(() => {
    localStorage.clear()
    server.loadResults.mockReset().mockResolvedValue([])
    server.saveResult.mockReset().mockImplementation(async ({data}) => ({
      lesson: data.lesson, best: null, saved: false, matched: false, lab: false, manual: false, ...data.update,
    }))
  })

  it('persists and reverses manual and lab completion by lesson', async () => {
    const {result} = renderHook(() => useResults())
    await waitFor(() => expect(server.loadResults).toHaveBeenCalled())

    act(() => result.current.change(16, {lab: true}))
    expect(localStorage.getItem('seclab:lesson:16:lab')).toBe('true')
    await waitFor(() => expect(result.current.scores[16]?.lab).toBe(true))

    act(() => result.current.change(17, {manual: true}))
    expect(localStorage.getItem('seclab:lesson:17:manual')).toBe('true')
    await waitFor(() => expect(result.current.scores[17]?.manual).toBe(true))

    act(() => result.current.change(17, {manual: false}))
    expect(localStorage.getItem('seclab:lesson:17:manual')).toBe('false')
    await waitFor(() => expect(result.current.scores[17]?.manual).toBe(false))
    expect(localStorage.getItem('seclab:lesson:16:lab')).toBe('true')
  })

  it('restores local completion and queues it for existing synchronization', async () => {
    localStorage.setItem('seclab:lesson:16:lab', 'true')
    localStorage.setItem('seclab:lesson:17:manual', 'false')
    const {result} = renderHook(() => useResults())

    await waitFor(() => expect(result.current.scores[16]?.lab).toBe(true))
    await waitFor(() => expect(server.saveResult).toHaveBeenCalledTimes(1))
    expect(server.saveResult).toHaveBeenCalledWith({data: {lesson: 16, update: {lab: true}}})
    expect(result.current.scores[17]?.manual ?? false).toBe(false)
  })

  it('keeps best scores from multiple lessons across reloads when synchronization fails', async () => {
    server.loadResults.mockRejectedValue(new Error('offline'))
    const first = renderHook(() => useResults())
    await waitFor(() => expect(first.result.current.failed).toBe(true))

    act(() => {
      first.result.current.change(1, {best: 5})
      first.result.current.change(2, {best: 4})
      first.result.current.change(1, {best: 1})
    })
    expect(localStorage.getItem('seclab:lesson:1:best')).toBe('5')
    expect(localStorage.getItem('seclab:lesson:2:best')).toBe('4')
    first.unmount()

    const restored = renderHook(() => useResults())
    await waitFor(() => expect(restored.result.current.scores[1]?.best).toBe(5))
    expect(restored.result.current.scores[2]?.best).toBe(4)

    server.loadResults.mockResolvedValue([])
    await act(async () => { await restored.result.current.sync() })
    await waitFor(() => expect(server.saveResult).toHaveBeenCalledTimes(2))
    expect(server.saveResult).toHaveBeenCalledWith({data: {lesson: 1, update: {best: 5}}})
    expect(server.saveResult).toHaveBeenCalledWith({data: {lesson: 2, update: {best: 4}}})
  })

  it('keeps a higher score received from the server in the browser cache', async () => {
    localStorage.setItem('seclab:lesson:1:best', '2')
    server.loadResults.mockResolvedValue([{lesson: 1, best: 5, saved: false, matched: false, lab: false, manual: false}])
    const {result} = renderHook(() => useResults())

    await waitFor(() => expect(result.current.scores[1]?.best).toBe(5))
    expect(localStorage.getItem('seclab:lesson:1:best')).toBe('5')
    expect(server.saveResult).not.toHaveBeenCalled()
  })
})
