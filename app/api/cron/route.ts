import { NextResponse } from "next/server";
import { db } from "@/db";
import { services } from "@/db/schema";
import { runServiceCheck } from "@/lib/monitor";

export const dynamic = 'force-dynamic';

/**
 * GET /api/cron
 * 
 * Scheduled Polling Sweep trigger. When invoked (e.g. by Vercel Cron or a local interval),
 * it fetches all active services and executes a concurrent health check for each node.
 * Uses the robust, centralized monitor engine.
 * 
 * @returns NextResponse with overall sweep results, or 500 status on system failure.
 */
export async function GET() {
  try {
    const allServices = await db.select().from(services);
    
    // Execute concurrent health sweeps for all service nodes
    const results = await Promise.all(
      allServices.map(async (service) => {
        try {
          const result = await runServiceCheck(service.id);
          return { name: service.name, ...result };
        } catch (err: any) {
          console.error(`[CRON] Sweep failed for service ${service.name} (ID: ${service.id}):`, err);
          return { name: service.name, error: err.message || "Failed" };
        }
      })
    );

    return NextResponse.json({ message: "Global telemetry sweep completed", results });
  } catch (error: any) {
    console.error("[CRON] Global system telemetry sweep failed:", error);
    return NextResponse.json(
      { error: "Internal system failure during cron execution", details: error.message },
      { status: 500 }
    );
  }
}