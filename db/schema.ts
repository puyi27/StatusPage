import { pgTable, serial, text, timestamp, boolean, integer, jsonb } from "drizzle-orm/pg-core";

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  isUp: boolean('is_up').default(true),
  lastChecked: timestamp('last_checked', { withTimezone: true }).defaultNow(),
  validationRules: jsonb('validation_rules').default([]), // [{type: 'json_not_empty', path: 'data'}, {type: 'status_200'}]
  headers: jsonb('headers').default({}),
});

export const serviceLogs = pgTable("service_logs", {
  serviceId: integer("service_id").references(() => services.id, { onDelete: 'cascade' }).notNull(),
  isUp: boolean("is_up").notNull(),
  latencyMs: integer("latency_ms").notNull(),
  statusCode: integer("status_code"),
  errorMessage: text("error_message"),
  responsePayload: jsonb("response_payload"),
  checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
});