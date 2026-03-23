import { NextResponse } from "next/server";
import { db } from "../../../../db";
import { services, serviceLogs } from "../../../../db/schema";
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
        requestData: { type: "AUTO_POLLING_CHECK" },
        responseData
      });

      await db.update(services)
        .set({ isUp })
        .where(eq(services.id, service.id));
        
      return { name: service.name, status: isUp ? 'OK' : 'DOWN' };
    });

    const results = await Promise.all(checks);
    return NextResponse.json({ message: "Patrulla completada", results });
  } catch (error) {
    return NextResponse.json({ error: "Fallo en el sistema de vigilancia" }, { status: 500 });
  }
}