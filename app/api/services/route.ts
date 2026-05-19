import { NextResponse } from "next/server";
import { db } from "@/db";
import { services, serviceLogs } from "@/db/schema";
import { eq, desc, asc } from "drizzle-orm";
import { validateServiceInput } from "@/lib/validation";

/**
 * GET /api/services
 * 
 * Retrieves all monitored services from the database, along with their last 50 telemetry logs
 * to facilitate client-side sparkline renders.
 * 
 * @returns NextResponse with service array containing nested logs, or 500 status on database error.
 */
export async function GET() {
  try {
    const allServices = await db.select().from(services).orderBy(asc(services.id));
    
    // Fetch last 50 logs for each service to populate historical sparklines
    const data = await Promise.all(
      allServices.map(async (service) => {
        const logs = await db.select()
          .from(serviceLogs)
          .where(eq(serviceLogs.serviceId, service.id))
          .orderBy(desc(serviceLogs.checkedAt))
          .limit(50);
          
        return {
          ...service,
          logs: logs.reverse() // Sort chronologically (oldest to newest) for sparklines
        };
      })
    );

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("[API] GET /api/services failed:", error);
    return NextResponse.json(
      { error: "Failed to retrieve service telemetry records", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * POST /api/services
 * 
 * Registers a new service node to be monitored.
 * Validates request payload properties prior to saving to database.
 * 
 * @param request HTTP Request containing JSON body { name, url, headers, validationRules }
 * @returns NextResponse with the created service object, or 400/500 statuses on validation/DB failures.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    
    if (!body) {
      return NextResponse.json({ error: "Missing or invalid JSON body" }, { status: 400 });
    }

    // Perform thorough input validation
    const validationErrors = validateServiceInput(body);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { error: "Validation Failed", details: validationErrors },
        { status: 400 }
      );
    }
    
    const [newService] = await db.insert(services).values({
      name: body.name.trim(),
      url: body.url.trim(),
      isUp: true,
      headers: body.headers || {},
      validationRules: body.validationRules || [],
    }).returning();
    
    return NextResponse.json(newService, { status: 201 });
  } catch (error: any) {
    console.error("[API] POST /api/services failed:", error);
    return NextResponse.json(
      { error: "Internal database query failure during node deployment", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/services
 * 
 * Updates the configuration details (name, target URL, validation rules, headers) of an existing service.
 * Validates all modified properties prior to updating the database.
 * 
 * @param request HTTP Request containing JSON body { id, name, url, headers, validationRules }
 * @returns NextResponse with the updated service object, or 400/500 statuses on validation/DB failures.
 */
export async function PUT(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    
    if (!body) {
      return NextResponse.json({ error: "Missing or invalid JSON body" }, { status: 400 });
    }

    if (body.id === undefined || body.id === null || typeof body.id !== "number") {
      return NextResponse.json({ error: "Service ID is required and must be a number" }, { status: 400 });
    }

    // Perform thorough input validation
    const validationErrors = validateServiceInput(body);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { error: "Validation Failed", details: validationErrors },
        { status: 400 }
      );
    }
    
    const [updatedService] = await db.update(services).set({
      name: body.name.trim(),
      url: body.url.trim(),
      headers: body.headers || {},
      validationRules: body.validationRules || [],
    })
    .where(eq(services.id, body.id))
    .returning();
    
    if (!updatedService) {
      return NextResponse.json({ error: `Service node with ID ${body.id} not found` }, { status: 404 });
    }
    
    return NextResponse.json(updatedService);
  } catch (error: any) {
    console.error("[API] PUT /api/services failed:", error);
    return NextResponse.json(
      { error: "Internal database query failure during node update", details: error.message },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/services
 * 
 * Permanently removes a service monitor and purges all of its historical logs (via cascade).
 * 
 * @param request HTTP Request with `id` query parameter
 * @returns NextResponse containing success confirmation, or 400/500 statuses on validation/DB failures.
 */
export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idString = searchParams.get('id');
    
    if (!idString) {
      return NextResponse.json({ error: "Service ID parameter (?id=...) is required" }, { status: 400 });
    }

    const id = parseInt(idString);
    if (isNaN(id)) {
      return NextResponse.json({ error: "Service ID must be a valid number" }, { status: 400 });
    }

    // Delete telemetry logs (although schema onDelete cascade also guarantees this)
    await db.delete(serviceLogs).where(eq(serviceLogs.serviceId, id));
    
    const deleteResult = await db.delete(services).where(eq(services.id, id)).returning();

    if (deleteResult.length === 0) {
      return NextResponse.json({ error: `Service node with ID ${id} not found` }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: `Node with ID ${id} successfully purged` });
  } catch (error: any) {
    console.error("[API] DELETE /api/services failed:", error);
    return NextResponse.json(
      { error: "Internal database query failure during node purge", details: error.message },
      { status: 500 }
    );
  }
}