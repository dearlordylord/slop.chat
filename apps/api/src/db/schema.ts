import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

export const posts = pgTable("posts", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  tags: text("tags").array().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  // tsvector for full-text search - computed column managed by trigger
  searchVector: text("search_vector")
}, (table) => [
  index("posts_search_idx").using("gin", table.searchVector)
])

export type PostRow = typeof posts.$inferSelect
export type InsertPostRow = typeof posts.$inferInsert
