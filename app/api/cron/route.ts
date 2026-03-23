import { NextResponse } from "next/server";
import { db } from "../../../db";
import { services, serviceLogs } from "../../../db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const allServices = await db.select().from(services);

    const checks = allServices.map(async (service) => {
      let isUp = false;

      try {
        const res = await fetch(service.url, { 
          method: 'GET', 
          next: { revalidate: 0 },
          signal: AbortSignal.timeout(5000) 
        });
        
        isUp = res.status >= 200 && res.status < 400;
      } catch (err) {
        isUp = false;
      }

      await db.update(services)
        .set({ 
          isUp: isUp, 
          lastChecked: new Date() 
        })
        .where(eq(services.id, service.id));

      await db.insert(serviceLogs).values({
        serviceId: service.id,
        isUp: isUp,
      });
    });

    await Promise.all(checks);

    return NextResponse.json({ message: "Check completed" });
  } catch (error) {
    return NextResponse.json({ error: "Cron failed" }, { status: 500 });
  }
}