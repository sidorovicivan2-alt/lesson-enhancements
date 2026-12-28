import { course } from './material'
import type { Result } from './progress.functions'

export type Lesson = {
  id: number
  title: string
  uk: string
  video: string
  duration: string
  quiz: [string, string, string, string, string, string][]
  cards: [string, string][]
}

export const sections = [
  { title: 'Загальні поняття безпеки', lessons: course.slice(0, 19) },
  { title: 'Загрози та захист', lessons: course.slice(19, 57) },
  { title: 'Архітектура безпеки', lessons: course.slice(57, 75) },
  { title: 'Операції безпеки', lessons: course.slice(75, 104) },
  { title: 'Управління безпекою', lessons: course.slice(104) },
]

export const numberOf = (id: number) => id.toString().padStart(2, '0')
export const isDone = (result?: Result) => !!result && (result.best !== null || result.matched || result.lab || result.manual)
export const lessonXP = (result?: Result) => result?.manual ? 90 : (result?.best ?? 0) * 10 + (result?.matched ? 20 : 0) + (result?.lab ? 20 : 0)
export const durationSeconds = (duration: string) => duration.split(':').reduce((total, part) => total * 60 + Number(part), 0)
export const formatCourseTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  return hours ? `${hours} год ${minutes % 60} хв` : `${minutes} хв`
}
export const displayTitle = (lesson: Lesson) => lesson.id === 0 ? 'Вступ до курсу' : lesson.title
export const videoLink = (lesson: Lesson) => `https://www.youtube.com/watch?v=${lesson.video}&list=PLG49S3nxzAnl4QDVqK-hOnoqcSKEIDDuv`
export type Scores = Partial<Record<number, Result>>
