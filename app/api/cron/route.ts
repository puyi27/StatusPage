import { NextResponse } from "next/server";
import { db } from "@/db";
import { services } from "@/db/schema";
import { runServiceCheck } from "@/lib/monitor";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const allServices = await db.select().from(services);
    
    const results = await Promise.all(
      allServices.map(async (service) => {
        try {
          const result = await runServiceCheck(service.id);
          return { name: service.name, ...result };
        } catch (err) {
          return { name: service.name, error: "Failed" };
        }
      })
    );

    return NextResponse.json({ message: "Check completed", results });
  } catch (error) {
    return NextResponse.json({ error: "System failure" }, { status: 500 });
  }
}