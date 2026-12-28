import { boolean, integer, pgTable, primaryKey, uuid } from 'drizzle-orm/pg-core'

export const results = pgTable('lesson_results', {
  learner: uuid('learner').notNull(),
  lesson: integer('lesson').notNull(),
  saved: boolean('saved').notNull().default(false),
  best: integer('best'),
  matched: boolean('matched').notNull().default(false),
  lab: boolean('lab').notNull().default(false),
  manual: boolean('manual').notNull().default(false),
}, (table) => [primaryKey({ columns: [table.learner, table.lesson] })])
