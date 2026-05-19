import { db } from "@/db";
import { services, serviceLogs } from "@/db/schema";
import { eq } from "drizzle-orm";

/**
 * Interface defining a custom validation rule to be evaluated against the monitored endpoint's response.
 */
export interface ValidationRule {
  type: "json_contains_errors" | "json_not_empty" | "status_200";
  path?: string;
}

/**
 * Executes a live health check on a specific service node, evaluates all custom validation rules,
 * saves the telemetry log to the database, and updates the service status.
 * 
 * @param serviceId The ID of the service to check
 * @returns An object containing the final up status, latency, and status code
 * @throws Error if the service is not found in the database
 */
export async function runServiceCheck(serviceId: number) {
  // 1. Retrieve service configuration from the database
  const [service] = await db.select().from(services).where(eq(services.id, serviceId)).limit(1);
  if (!service) throw new Error(`Service with ID ${serviceId} not found`);

  const start = performance.now();
  let isUp = false;
  let statusCode: number | null = null;
  let errorMessage: string | null = null;
  let responsePayload: any = null;

  try {
    // 2. Perform the HTTP fetch check (with 10s default timeout limit)
    const response = await fetch(service.url, {
      method: "GET",
      headers: (service.headers as Record<string, string>) || {},
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    statusCode = response.status;
    const end = performance.now();
    const latencyMs = Math.round(end - start);

    // Try parsing JSON response if possible
    try {
      responsePayload = await response.json();
    } catch {
      responsePayload = null;
    }

    // Default status criteria is whether the HTTP request completed successfully (status 200-299)
    isUp = response.ok;

    // 3. Apply Custom Validation Rules (Motor de Reglas)
    const rules = (service.validationRules as ValidationRule[]) || [];
    
    for (const rule of rules) {
      // Rule type status_200: Enforces that the response status code is strictly 200 (not just any 2xx)
      if (rule.type === "status_200") {
        if (statusCode !== 200) {
          isUp = false;
          errorMessage = `Validation Failed: Status code is ${statusCode}, expected 200`;
          break; // Stop evaluating further rules if we failed status code criteria
        }
      }

      // Rule type json_contains_errors: Fails if a specific JSON path lists active errors
      if (rule.type === "json_contains_errors") {
        const errors = getNestedValue(responsePayload, rule.path || "errors");
        if (Array.isArray(errors) && errors.length > 0) {
          isUp = false;
          errorMessage = "Validation Failed: Response contains active errors";
          break;
        }
      }
      
      // Rule type json_not_empty: Fails if a specific JSON path returns an empty array
      if (rule.type === "json_not_empty") {
        const data = getNestedValue(responsePayload, rule.path || "data");
        if (Array.isArray(data) && data.length === 0) {
          isUp = false;
          errorMessage = "Validation Failed: Expected response data array is empty";
          break;
        }
      }
    }

    // 4. Record telemetry results and return
    await saveLog(service.id, isUp, latencyMs, statusCode, errorMessage, responsePayload);
    return { isUp, latencyMs, statusCode };

  } catch (error: any) {
    // Handle failures such as timeouts, dns failures, connection refused
    const latencyMs = Math.round(performance.now() - start);
    isUp = false;
    errorMessage = error.name === "TimeoutError" ? "Timeout (exceeded 10000ms limit)" : error.message;
    
    await saveLog(service.id, false, latencyMs, statusCode || 500, errorMessage, null);
    return { isUp: false, latencyMs, statusCode: 500 };
  }
}

/**
 * Persists the check log in database and updates the master status of the service.
 * 
 * @private
 */
async function saveLog(
  serviceId: number,
  isUp: boolean,
  latencyMs: number,
  statusCode: number | null,
  errorMessage: string | null,
  responsePayload: any
) {
  // Insert deep telemetry log entry
  await db.insert(serviceLogs).values({
    serviceId,
    isUp,
    latencyMs,
    statusCode,
    errorMessage,
    responsePayload,
    checkedAt: new Date(),
  });

  // Update the service header status and timestamp
  await db.update(services)
    .set({ isUp, lastChecked: new Date() })
    .where(eq(services.id, serviceId));
}

/**
 * Accesses nested properties inside a JSON object via dot notation.
 * 
 * @param obj The target object (e.g., { data: { list: [] } })
 * @param path The path string (e.g., "data.list")
 * @returns The value at path or undefined
 */
function getNestedValue(obj: any, path: string) {
  if (!obj || typeof obj !== "object") return undefined;
  return path.split('.').reduce((acc, part) => acc && acc[part], obj);
}
