import { relations } from "drizzle-orm";
import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable("users", {
  id: uuid().primaryKey().defaultRandom(),
  email: varchar({ length: 256 }).unique().notNull(),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const usersRelations = relations(users, ({ many }) => ({
  chirps: many(chirps),
}));

export type NewUser = typeof users.$inferInsert;

export const chirps = pgTable("chirps", {
  id: uuid().primaryKey().defaultRandom(),
  body: varchar({ length: 256 }).notNull(),
  userId: uuid()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp().notNull().defaultNow(),
  updatedAt: timestamp()
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const chirpsRelations = relations(chirps, ({ one }) => ({
  user: one(users, {
    fields: [chirps.userId],
    references: [users.id],
  }),
}));

export type NewChirp = typeof chirps.$inferInsert;
