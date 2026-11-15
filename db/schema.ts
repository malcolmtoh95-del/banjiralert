import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
export const state = sqliteTable("banjiralert_state", {
  id: integer("id").primaryKey(),
  payload: text("payload").notNull(),
  revision: integer("revision").notNull().default(0),
});
