import { NextResponse } from "next/server";
import { db } from "../../../db";
import { serviceLogs, services } from "../../../db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    // 1. Guardamos el registro detallado de la llamada
    await db.insert(serviceLogs).values({
      serviceId: body.serviceId,
      isUp: body.isUp,
      statusCode: body.statusCode,
      errorMessage: body.errorMessage,
      requestData: body.requestData,
      responseData: body.responseData,
    });

    // 2. Actualizamos el estado general del servicio (para saber si AHORA MISMO está caído o no)
    await db.update(services)
      .set({ 
        isUp: body.isUp, 
        lastChecked: new Date() 
      })
      .where(eq(services.id, body.serviceId));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error guardando el log:", error);
    return NextResponse.json({ error: "Fallo al guardar el log" }, { status: 500 });
  }
}