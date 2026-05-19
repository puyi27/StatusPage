import { NextResponse } from "next/server";
import { db } from "@/db";
import { services } from "@/db/schema";
import { eq } from "drizzle-orm";
import { runServiceCheck } from "@/lib/monitor";

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron/check
 * 
 * Executes live health telemetry checks.
 * - If an `id` query parameter is passed (?id=X), it triggers an on-demand check for that specific service node.
 * - If no parameter is specified, it sweeps and triggers health checks for all registered nodes.
 * 
 * This refactored endpoint routes execution through the unified validation engine in `lib/monitor.ts`,
 * completely fixing structural database column mismatch issues.
 * 
 * @param request HTTP Request containing optional query parameters
 * @returns NextResponse with status reports of the checked nodes, or 400/404/500 errors on failures.
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idString = searchParams.get('id');
    
    // CASE 1: Trigger a check on a single specific node
    if (idString) {
      const id = parseInt(idString);
      if (isNaN(id)) {
        return NextResponse.json({ error: "Service ID parameter must be a valid number" }, { status: 400 });
      }

      // Verify that the node exists before trying to check it
      const [service] = await db.select().from(services).where(eq(services.id, id)).limit(1);
      if (!service) {
        return NextResponse.json({ error: `Service node with ID ${id} not found` }, { status: 404 });
      }

      // Execute live telemetry ping, rules check, database write, and state update
      const result = await runServiceCheck(id);
      return NextResponse.json({
        message: `Telemetry sweep completed for node: ${service.name}`,
        service: {
          id: service.id,
          name: service.name,
          url: service.url,
          ...result
        }
      });
    }

    // CASE 2: Sweep and check ALL registered nodes (System-wide Polling)
    const allServices = await db.select().from(services);
    
    const results = await Promise.all(
      allServices.map(async (service) => {
        try {
          const checkResult = await runServiceCheck(service.id);
          return {
            id: service.id,
            name: service.name,
            status: checkResult.isUp ? "OK" : "DOWN",
            statusCode: checkResult.statusCode,
            latencyMs: checkResult.latencyMs
          };
        } catch (err: any) {
          console.error(`[CRON SWEEP] Check failed for "${service.name}" (ID: ${service.id}):`, err);
          return {
            id: service.id,
            name: service.name,
            status: "FAILED",
            error: err.message || "Execution exception"
          };
        }
      })
    );

    return NextResponse.json({
      message: "Global telemetry sweep completed",
      totalChecked: allServices.length,
      results
    });

  } catch (error: any) {
    console.error("[CRON SWEEP] Global execution failure:", error);
    return NextResponse.json(
      { error: "System failure during health check execution", details: error.message },
      { status: 500 }
    );
  }
}