import { describe, expect, it } from 'vitest'
import { course } from './material'
import { isDone } from './course'
import { getLab } from './labs'

describe('lesson labs', () => {
  it('provides three practical steps and a tool for every lesson', () => {
    expect(course).toHaveLength(121)
    for (const lesson of course) {
      const lab = getLab(lesson.id)
      expect(lab.steps).toHaveLength(3)
      expect(lab.steps.every(step => step.trim().length > 0)).toBe(true)
    }
  })

  it('includes the SHA-256 comparison for the hashing lesson', () => {
    expect(getLab(16).tool).toBe('cyberchef')
    expect(getLab(16).command).toBe("printf 'SecLab' | sha256sum")
  })

  it('counts each completion method without erasing the others', () => {
    const empty = {lesson: 1, saved: false, best: null, matched: false, lab: false, manual: false}
    expect(isDone(empty)).toBe(false)
    expect(isDone({...empty, lab: true})).toBe(true)
    expect(isDone({...empty, manual: true})).toBe(true)
    expect(isDone({...empty, best: 0, manual: false})).toBe(true)
    expect(isDone({...empty, matched: true, manual: false})).toBe(true)
  })
})
