import { NextResponse } from "next/server";
import { db } from "../../../db";
import { services, serviceLogs } from "../../../db/schema";
import { eq, desc } from "drizzle-orm";

export async function GET() {
  try {
    const allServices = await db.select().from(services);
    
    // Fetch last 50 logs for each service to show a mini-sparkline
    const data = await Promise.all(allServices.map(async (service) => {
      const logs = await db.select()
        .from(serviceLogs)
        .where(eq(serviceLogs.serviceId, service.id))
        .orderBy(desc(serviceLogs.checkedAt))
        .limit(50);
        
      return {
        ...service,
        logs: logs.reverse()
      };
    }));

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("GET /api/services error:", error);
    return NextResponse.json({ error: error.message || "Internal Server Error" }, { status: 500 });
  }

}


export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    const newService = await db.insert(services).values({
      name: body.name,
      url: body.url,
      isUp: true,
      headers: body.headers || {},
      validationRules: body.validationRules || [],
    }).returning();
    
    return NextResponse.json(newService);
  } catch (error) {
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    
    const updatedService = await db.update(services).set({
      name: body.name,
      url: body.url,
      headers: body.headers || {},
      validationRules: body.validationRules || [],
    }).where(eq(services.id, body.id)).returning();
    
    return NextResponse.json(updatedService);
  } catch (error) {
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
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