import { NextResponse } from "next/server";
import { db } from "../../../db";
import { services, serviceLogs } from "../../../db/schema";
import { eq } from "drizzle-orm";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const allServices = await db.select().from(services);
    
    const checks = allServices.map(async (service) => {
      const start = performance.now();
      let isUp = false;
      let statusCode = null;
      let errorMessage = null;
      let responseData = null;

      try {
        const response = await fetch(service.url, { 
          method: 'GET', 
          cache: 'no-store',
          signal: AbortSignal.timeout(5000) 
        });
        
        const end = performance.now();
        const latency = Math.round(end - start);
        
        isUp = response.ok;
        statusCode = response.status;
        responseData = { latency_ms: latency, status: response.statusText };
      } catch (error: any) {
        isUp = false;
        statusCode = 500;
        errorMessage = error.message || "Connection Timeout";
      }

      await db.insert(serviceLogs).values({
        serviceId: service.id,
        isUp,
        statusCode,
        errorMessage,
        requestData: { type: "AUTO_POLLING_CHECK", target_url: service.url },
        responseData
      });

      await db.update(services)
        .set({ isUp, lastChecked: new Date() })
        .where(eq(services.id, service.id));
        
      if (!isUp) {
        const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
        
        if (webhookUrl) {
          const payload = {
            content: `🚨 **CRITICAL ALERT** 🚨\nNode **${service.name}** is offline.\nStatus Code: ${statusCode}\nError: ${errorMessage}`
          };
          
          await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          }).catch(() => {});
        }
      }

      return { name: service.name, status: isUp ? 'OK' : 'DOWN' };
    });

    const results = await Promise.all(checks);
    return NextResponse.json({ message: "Check completed", results });
  } catch (error) {
    return NextResponse.json({ error: "System failure" }, { status: 500 });
  }
}