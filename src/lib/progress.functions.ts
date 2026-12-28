import { createServerFn } from '@tanstack/react-start'
import { getCookie, setCookie } from '@tanstack/react-start/server'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../../db/index.js'
import { results } from '../../db/schema.js'

function learnerId() {
  const existing = z.uuid().safeParse(getCookie('seclab-learner'))
  if (existing.success) return existing.data
  const id = crypto.randomUUID()
  setCookie('seclab-learner', id, {
    httpOnly: true, sameSite: 'lax', secure: import.meta.env.PROD, path: '/', maxAge: 31536000,
  })
  return id
}

const columns = { lesson: results.lesson, best: results.best, matched: results.matched, saved: results.saved, lab: results.lab, manual: results.manual }

export const loadResults = createServerFn({ method: 'POST' }).handler(async () => {
  const learner = learnerId()
  return db.select(columns).from(results).where(eq(results.learner, learner))
})

const change = z.object({
  lesson: z.number().int().min(0).max(120),
  update: z.union([
    z.object({ saved: z.boolean() }),
    z.object({ best: z.number().int().min(0).max(5) }),
    z.object({ matched: z.literal(true) }),
    z.object({ lab: z.boolean() }),
    z.object({ manual: z.boolean() }),
  ]),
})

export type Change = z.infer<typeof change>['update']
export type Result = Awaited<ReturnType<typeof loadResults>>[number]

export const saveResult = createServerFn({ method: 'POST' })
  .validator(change)
  .handler(async ({ data: { lesson, update } }) => {
    const learner = learnerId()
    const [result] = await db.insert(results).values({ learner, lesson, ...update })
      .onConflictDoUpdate({
        target: [results.learner, results.lesson],
        set: 'best' in update ? { best: sql`greatest(${results.best}, ${update.best})` } : update,
      }).returning(columns)
    return result
  })
