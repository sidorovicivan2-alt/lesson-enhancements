import { describe, expect, it } from 'vitest'
import { durationSeconds, formatCourseTime, lessonXP } from './course'

describe('course progress', () => {
  const empty = {lesson: 1, saved: false, best: null, matched: false, lab: false, manual: false}

  it('grants 90 XP for manual completion without doubling exercise XP', () => {
    expect(lessonXP({...empty, manual: true})).toBe(90)
    expect(lessonXP({...empty, manual: true, best: 5, matched: true, lab: true})).toBe(90)
    expect(lessonXP({...empty, manual: false, best: 3, lab: true})).toBe(50)
    expect(lessonXP({...empty, manual: false})).toBe(0)
  })

  it('formats the total duration of completed videos in minutes and hours', () => {
    expect(durationSeconds('11:49')).toBe(709)
    expect(durationSeconds('1:02:03')).toBe(3723)
    expect(formatCourseTime(709)).toBe('11 хв')
    expect(formatCourseTime(3723)).toBe('1 год 2 хв')
    expect(formatCourseTime(0)).toBe('0 хв')
  })
})
