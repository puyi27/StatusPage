/**
 * FAE Technology API - Input Validation Utility
 * Zero-dependency, lightweight, and type-safe schema validator.
 */

export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Validates the input payload when creating or updating a monitoring service.
 * 
 * @param data The service input payload
 * @returns An array of ValidationError objects, empty if input is valid
 */
export function validateServiceInput(data: any): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate name
  if (data.name === undefined || data.name === null) {
    errors.push({ field: "name", message: "Service name is required" });
  } else if (typeof data.name !== "string" || data.name.trim() === "") {
    errors.push({ field: "name", message: "Service name must be a non-empty string" });
  } else if (data.name.length > 100) {
    errors.push({ field: "name", message: "Service name must be less than 100 characters" });
  }

  // Validate URL
  if (data.url === undefined || data.url === null) {
    errors.push({ field: "url", message: "Service URL is required" });
  } else if (typeof data.url !== "string" || data.url.trim() === "") {
    errors.push({ field: "url", message: "Service URL must be a non-empty string" });
  } else {
    try {
      const parsedUrl = new URL(data.url);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        errors.push({ field: "url", message: "Service URL must use HTTP or HTTPS protocol" });
      }
    } catch {
      errors.push({ field: "url", message: "Service URL must be a valid absolute URL (e.g. https://api.example.com)" });
    }
  }

  // Validate headers
  if (data.headers !== undefined && data.headers !== null) {
    if (typeof data.headers !== "object" || Array.isArray(data.headers)) {
      errors.push({ field: "headers", message: "Headers must be a valid key-value object" });
    } else {
      for (const [key, value] of Object.entries(data.headers)) {
        if (typeof value !== "string") {
          errors.push({ field: `headers.${key}`, message: "Header values must be strings" });
        }
      }
    }
  }

  // Validate validationRules
  if (data.validationRules !== undefined && data.validationRules !== null) {
    if (!Array.isArray(data.validationRules)) {
      errors.push({ field: "validationRules", message: "Validation rules must be an array" });
    } else {
      const validTypes = ["json_contains_errors", "json_not_empty", "status_200"];
      data.validationRules.forEach((rule: any, index: number) => {
        if (typeof rule !== "object" || rule === null) {
          errors.push({ field: `validationRules[${index}]`, message: "Each validation rule must be an object" });
          return;
        }
        if (!validTypes.includes(rule.type)) {
          errors.push({
            field: `validationRules[${index}].type`,
            message: `Validation rule type must be one of: ${validTypes.join(", ")}`
          });
        }
        if (rule.path !== undefined && rule.path !== null && typeof rule.path !== "string") {
          errors.push({
            field: `validationRules[${index}].path`,
            message: "Validation rule path must be a string if provided"
          });
        }
      });
    }
  }

  return errors;
}

/**
 * Validates the telemetry log payload sent by external/automated monitoring clients.
 * 
 * @param data The log payload data
 * @returns An array of ValidationError objects, empty if input is valid
 */
export function validateLogInput(data: any): ValidationError[] {
  const errors: ValidationError[] = [];

  // Validate serviceId
  if (data.serviceId === undefined || data.serviceId === null) {
    errors.push({ field: "serviceId", message: "Service ID is required" });
  } else if (typeof data.serviceId !== "number" || !Number.isInteger(data.serviceId) || data.serviceId <= 0) {
    errors.push({ field: "serviceId", message: "Service ID must be a positive integer" });
  }

  // Validate isUp
  if (data.isUp === undefined || data.isUp === null) {
    errors.push({ field: "isUp", message: "isUp status is required" });
  } else if (typeof data.isUp !== "boolean") {
    errors.push({ field: "isUp", message: "isUp must be a boolean" });
  }

  // Validate statusCode
  if (data.statusCode !== undefined && data.statusCode !== null) {
    if (typeof data.statusCode !== "number" || !Number.isInteger(data.statusCode)) {
      errors.push({ field: "statusCode", message: "Status code must be an integer" });
    }
  }

  // Validate latencyMs
  if (data.latencyMs !== undefined && data.latencyMs !== null) {
    if (typeof data.latencyMs !== "number" || !Number.isInteger(data.latencyMs) || data.latencyMs < 0) {
      errors.push({ field: "latencyMs", message: "Latency (ms) must be a non-negative integer" });
    }
  }

  return errors;
}
