import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idStr } = await params;
    const serviceId = parseInt(idStr);

    const { searchParams } = new URL(req.url);
    const range = searchParams.get("range") || "1 hour"; // e.g., '1 hour', '24 hours', '7 days'

    // Use TimescaleDB continuous aggregate view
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
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
