import { db } from "@/db";
import { services, serviceLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

export interface ValidationRule {
  type: "json_contains_errors" | "json_not_empty" | "status_200";
  path?: string;
}

export async function runServiceCheck(serviceId: number) {
  const [service] = await db.select().from(services).where(eq(services.id, serviceId)).limit(1);
  if (!service) throw new Error("Service not found");

  const start = performance.now();
  let isUp = false;
  let statusCode: number | null = null;
  let errorMessage: string | null = null;
  let responsePayload: any = null;

  try {
    const response = await fetch(service.url, {
      method: "GET",
      headers: (service.headers as Record<string, string>) || {},
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    statusCode = response.status;
    const end = performance.now();
    const latencyMs = Math.round(end - start);

    try {
      responsePayload = await response.json();
    } catch {
      responsePayload = null;
    }

    isUp = response.ok;

    // Apply Custom Validation Rules (Motor de Reglas)
    const rules = (service.validationRules as ValidationRule[]) || [];
    
    for (const rule of rules) {
      if (rule.type === "json_contains_errors") {
        const errors = getNestedValue(responsePayload, rule.path || "errors");
        if (Array.isArray(errors) && errors.length > 0) {
          isUp = false;
          errorMessage = "Validation Failed: Response contains errors";
        }
      }
      
      if (rule.type === "json_not_empty") {
        const data = getNestedValue(responsePayload, rule.path || "data");
        if (Array.isArray(data) && data.length === 0) {
          isUp = false;
          errorMessage = "Validation Failed: Response array is empty";
        }
      }
    }

    await saveLog(service.id, isUp, latencyMs, statusCode, errorMessage, responsePayload);
    return { isUp, latencyMs, statusCode };

  } catch (error: any) {
    const latencyMs = Math.round(performance.now() - start);
    isUp = false;
    errorMessage = error.name === "TimeoutError" ? "Timeout" : error.message;
    
    await saveLog(service.id, false, latencyMs, statusCode || 500, errorMessage, null);
    return { isUp: false, latencyMs, statusCode: 500 };
  }
}

async function saveLog(serviceId: number, isUp: boolean, latencyMs: number, statusCode: number | null, errorMessage: string | null, responsePayload: any) {
  await db.insert(serviceLogs).values({
    serviceId,
    isUp,
    latencyMs,
    statusCode,
    errorMessage,
    responsePayload,
    checkedAt: new Date(),
  });

  await db.update(services)
    .set({ isUp, lastChecked: new Date() })
    .where(eq(services.id, serviceId));
}

function getNestedValue(obj: any, path: string) {
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}
