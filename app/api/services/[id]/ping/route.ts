import { NextResponse } from "next/server";
import { runServiceCheck } from "@/lib/monitor";

/**
 * POST /api/services/[id]/ping
 * 
 * Triggers an immediate, on-demand health check for a specific service node,
 * bypassing the standard scheduling interval. This is useful for manual checks 
 * directly from the dashboard after editing a configuration or resolving an outage.
 * 
 * @param req The incoming HTTP request
 * @param params Context object containing the dynamic service `id` path parameter
 * @returns NextResponse containing the fresh telemetry result, or error statuses.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Resolve and parse the dynamic route parameter
    const { id: idStr } = await params;
    const id = parseInt(idStr);

    if (isNaN(id)) {
      return NextResponse.json({ error: "Service ID path parameter must be a valid number" }, { status: 400 });
    }

    // 2. Perform health check, rules engine processing, and DB write operations
    const result = await runServiceCheck(id);
    return NextResponse.json(result);

  } catch (error: any) {
    console.error(`[API] POST /api/services/[id]/ping failed:`, error);
    
    // Return a structured error response
    return NextResponse.json(
      { error: "On-demand node health check execution failed", details: error.message },
      { status: 500 }
    );
  }
}
