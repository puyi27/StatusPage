import { NextResponse } from "next/server";
import { db } from "../../../db";
import { services, serviceLogs } from "../../../db/schema";
import { eq } from "drizzle-orm";

export async function GET() {
  try {
    const allServices = await db.select().from(services);
    const allLogs = await db.select().from(serviceLogs);

    const data = allServices.map(service => ({
      ...service,
      logs: allLogs.filter(log => log.serviceId === service.id)
    }));

    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const newService = await db.insert(services).values({
      name: body.name,
      url: body.url,
      isUp: true
    }).returning();
    
    return NextResponse.json(newService);
  } catch (error) {
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idString = searchParams.get('id');
    
    if (!idString) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const id = parseInt(idString);

    await db.delete(serviceLogs).where(eq(serviceLogs.serviceId, id));
    await db.delete(services).where(eq(services.id, id));

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}