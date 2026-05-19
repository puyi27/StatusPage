import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

/**
 * GET /api/services/[id]/metrics
 * 
 * Fetches aggregated performance metrics for a service node over a specified time duration (e.g. "1 hour", "24 hours", "7 days").
 * Leverages TimescaleDB's high-performance continuous aggregates (`latency_buckets_1m`) for sub-second retrieval times.
 * 
 * @param req The incoming HTTP request containing search parameters (e.g. ?range=24+hours)
 * @param params Context object containing the dynamic service `id` path parameter
 * @returns NextResponse containing rows of historical aggregate stats, or error statuses.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // 1. Parse dynamic route parameters
    const { id: idStr } = await params;
    const serviceId = parseInt(idStr);

    if (isNaN(serviceId)) {
      return NextResponse.json({ error: "Service ID path parameter must be a valid number" }, { status: 400 });
    }

    // 2. Parse query search parameters for time ranges (default to '1 hour')
    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "1 hour"; 

    // Validate the time interval range to prevent unexpected SQL syntax errors
    const validIntervalRegex = /^[0-9]+\s+(minute|hour|day|week|month|year)s?$/i;
    if (!validIntervalRegex.test(range)) {
      return NextResponse.json(
        { error: "Invalid interval range. Format must be 'X hour(s)', 'X day(s)', etc." },
        { status: 400 }
      );
    }

    // 3. Query the TimescaleDB continuous aggregate view
    // Note: Drizzle `sql` handles parameterization, but range intervals in PostgreSQL CAST require careful binding.
    // We construct a clean parameterized interval string to maintain database injection protection.
    const stats = await db.execute(sql`
      SELECT 
        bucket,
        avg_latency,
        min_latency,
        max_latency,
        successful_checks,
        total_checks
      FROM latency_buckets_1m
      WHERE service_id = ${serviceId}
      AND bucket > NOW() - CAST(${range} AS INTERVAL)
      ORDER BY bucket ASC
    `);

    return NextResponse.json(stats.rows);
  } catch (error: any) {
    console.error(`[API] GET /api/services/[id]/metrics failed:`, error);
    return NextResponse.json(
      { error: "Failed to retrieve historical aggregated metrics", details: error.message },
      { status: 500 }
    );
  }
}
