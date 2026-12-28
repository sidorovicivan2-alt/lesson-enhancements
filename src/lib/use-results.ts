import { useCallback, useEffect, useRef, useState } from 'react'
import { loadResults, saveResult, type Change } from './progress.functions'
import type { Scores } from './course'

type Pending = {lesson: number; update: Change}

export function useResults() {
  const [scores, setScores] = useState<Scores>({})
  const [changes, setChanges] = useState<Pending[]>([])
  const [failed, setFailed] = useState(false)
  const [storageFailed, setStorageFailed] = useState(false)
  const queue = useRef<Pending[]>([])
  const syncing = useRef(false)
  const ready = useRef(false)

  const rememberBest = useCallback((lesson: number, best: number) => {
    try {
      const key = `seclab:lesson:${lesson}:best`
      const stored = localStorage.getItem(key)
      const previous = stored !== null && /^[0-5]$/.test(stored) ? Number(stored) : 0
      localStorage.setItem(key, String(Math.max(previous, best)))
    } catch {
      setStorageFailed(true)
    }
  }, [])

  const sync = useCallback(async () => {
    if (syncing.current) return
    syncing.current = true
    try {
      if (!ready.current) {
        const rows = await loadResults()
        setScores(Object.fromEntries(rows.map(row => [row.lesson, row])))
        rows.forEach(row => { if (row.best !== null) rememberBest(row.lesson, row.best) })
        const latest = new Map<string, number>()
        const bestScores = new Map<number, {score: number; index: number}>()
        queue.current.forEach(({lesson, update}, index) => {
          if ('lab' in update) latest.set(`${lesson}:lab`, index)
          if ('manual' in update) latest.set(`${lesson}:manual`, index)
          if ('best' in update && (bestScores.get(lesson)?.score ?? -1) <= update.best) {
            bestScores.set(lesson, {score: update.best, index})
          }
        })
        queue.current = queue.current.filter(({lesson, update}, index) => {
          if ('best' in update) {
            if (bestScores.get(lesson)?.index !== index) return false
            const saved = rows.find(row => row.lesson === lesson)?.best
            return saved == null || saved < update.best
          }
          const field = 'lab' in update ? 'lab' : 'manual' in update ? 'manual' : null
          if (!field) return true
          if (latest.get(`${lesson}:${field}`) !== index) return false
          const value = 'lab' in update ? update.lab : 'manual' in update ? update.manual : false
          return (rows.find(row => row.lesson === lesson)?.[field] ?? false) !== value
        })
        setChanges(queue.current.slice())
        ready.current = true
      }
      while (queue.current.length) {
        const row = await saveResult({data: queue.current[0]})
        if (row.best !== null) rememberBest(row.lesson, row.best)
        setScores(previous => ({...previous, [row.lesson]: row}))
        queue.current.shift()
        setChanges(queue.current.slice())
      }
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      syncing.current = false
    }
  }, [rememberBest])

  useEffect(() => {
    try {
      for (let lesson = 0; lesson <= 120; lesson++) {
        const best = localStorage.getItem(`seclab:lesson:${lesson}:best`)
        if (best !== null && /^[0-5]$/.test(best)) queue.current.push({lesson, update: {best: Number(best)}})
        for (const field of ['lab', 'manual'] as const) {
          const value = localStorage.getItem(`seclab:lesson:${lesson}:${field}`)
          if (value === 'true' || value === 'false') {
            const update: Change = field === 'lab' ? {lab: value === 'true'} : {manual: value === 'true'}
            queue.current.push({lesson, update})
          }
        }
      }
      setChanges(queue.current.slice())
    } catch {
      setStorageFailed(true)
    }
    void sync()
  }, [sync])
  function change(lesson: number, update: Change) {
    if ('best' in update) rememberBest(lesson, update.best)
    if ('lab' in update || 'manual' in update) {
      const field = 'lab' in update ? 'lab' : 'manual'
      const value = 'lab' in update ? update.lab : update.manual
      try {
        localStorage.setItem(`seclab:lesson:${lesson}:${field}`, String(value))
      } catch {
        setStorageFailed(true)
      }
    }
    const pending = {lesson, update}
    queue.current.push(pending)
    setChanges(queue.current.slice())
    void sync()
  }
  const display = {...scores}
  for (const {lesson, update} of changes) {
    const prior = display[lesson] ?? {lesson, best: null, saved: false, matched: false, lab: false, manual: false}
    display[lesson] = 'best' in update ? {...prior, best: Math.max(prior.best ?? 0, update.best)} : {...prior, ...update}
  }
  return {scores: display, change, failed, storageFailed, sync}
}
