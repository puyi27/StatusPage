import { NextResponse } from "next/server";
import { db } from "@/db";
import { serviceLogs, services } from "@/db/schema";
import { eq } from "drizzle-orm";
import { validateLogInput } from "@/lib/validation";

/**
 * POST /api/logs
 * 
 * Public telemetry ingestion endpoint. Allows external monitoring daemons or services
 * to submit status logs, updates the node's central uptime status, and fires
 * alert notifications (e.g. Discord webhooks) if a system offline event occurs.
 * 
 * @param request HTTP request containing JSON body { serviceId, isUp, statusCode, errorMessage, latencyMs, responsePayload }
 * @returns NextResponse indicating success, or 400/500 status on failure
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    
    if (!body) {
      return NextResponse.json({ error: "Missing or invalid JSON body" }, { status: 400 });
    }

    // Perform structured input validation
    const validationErrors = validateLogInput(body);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        { error: "Validation Failed", details: validationErrors },
        { status: 400 }
      );
    }

    const { serviceId, isUp, statusCode, errorMessage, latencyMs, responsePayload, responseData } = body;

    // 1. Verify that the target service exists before attempting database insert
    const [targetService] = await db.select().from(services).where(eq(services.id, serviceId)).limit(1);
    if (!targetService) {
      return NextResponse.json({ error: `Service node with ID ${serviceId} does not exist` }, { status: 404 });
    }

    // 2. Insert telemetry log record into the timeseries log table
    await db.insert(serviceLogs).values({
      serviceId,
      isUp,
      statusCode: statusCode ?? null,
      errorMessage: errorMessage ?? null,
      latencyMs: latencyMs || 0,
      responsePayload: responsePayload || responseData || null,
      checkedAt: new Date(),
    });

    // 3. Update the master health flag and timestamp of the monitored service node
    await db.update(services)
      .set({ 
        isUp, 
        lastChecked: new Date() 
      })
      .where(eq(services.id, serviceId));

    // 4. Trigger alert notification workflow if the service node has failed
    if (!isUp) {
      const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
      
      if (webhookUrl) {
        const payload = {
          content: `🚨 **CRITICAL TELEMETRY ALERT** 🚨\nService Node **"${targetService.name}"** (ID: ${serviceId}) is OFFLINE.\n**URL**: ${targetService.url}\n**HTTP Status Code**: ${statusCode || "N/A"}\n**Error Details**: ${errorMessage || "Connection Timed Out"}`
        };
        
        // Execute background fetch without blocking the response
        fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch((err) => {
          console.error("[TELEMETRY ALERT] Discord webhook submission failed:", err);
        });
      }
    }

    return NextResponse.json({ success: true, message: "Telemetry packet ingested successfully" });
  } catch (error: any) {
    console.error("[API] POST /api/logs failed:", error);
    return NextResponse.json(
      { error: "Failed to ingest telemetry log packet", details: error.message },
      { status: 500 }
    );
  }
}