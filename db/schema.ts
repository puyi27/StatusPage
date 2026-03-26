import { pgTable, serial, text, timestamp, boolean, integer, json } from "drizzle-orm/pg-core";

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  isUp: boolean('is_up').default(true),
  lastChecked: timestamp('last_checked').defaultNow(),
  headers: text('headers')
});

export const serviceLogs = pgTable("service_logs", {
  id: serial("id").primaryKey(),
  serviceId: integer("service_id").references(() => services.id).notNull(),
  isUp: boolean("is_up").notNull(),
  statusCode: integer("status_code"), // Ej: 200, 404, 500
  errorMessage: text("error_message"), // Ej: "Proveedor sin stock"
  requestData: json("request_data"), // Lo que tú enviaste (ej. cantidad de manzanas)
  responseData: json("response_data"), // Lo que te respondieron
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
});