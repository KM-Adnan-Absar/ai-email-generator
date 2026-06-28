import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const emails = pgTable("emails", {
  id: serial().primaryKey(),
  originalEmail: text("original_email").notNull(),
  generatedReply: text("generated_reply").notNull(),
  modelUsed: text("model_used").notNull(),
  tone: text("tone").default("professional"),
  createdAt: timestamp("created_at").defaultNow(),
});
