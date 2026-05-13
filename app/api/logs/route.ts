import { NextResponse } from "next/server";
import { db } from "../../../db";
import { serviceLogs, services } from "../../../db/schema";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    
    await db.insert(serviceLogs).values({
      serviceId: body.serviceId,
      isUp: body.isUp,
      statusCode: body.statusCode,
      errorMessage: body.errorMessage,
      latencyMs: body.latencyMs || 0,
      responsePayload: body.responsePayload || body.responseData || null,
      checkedAt: new Date(),
    });


    await db.update(services)
      .set({ 
        isUp: body.isUp, 
        lastChecked: new Date() 
      })
      .where(eq(services.id, body.serviceId));

    if (!body.isUp) {
      const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
      
      if (webhookUrl) {
        const payload = {
          content: `🚨 **CRITICAL ALERT** 🚨\nNode ID **${body.serviceId}** is offline.\nStatus Code: ${body.statusCode}\nError: ${body.errorMessage}`
        };
        
        await fetch(webhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to save log" }, { status: 500 });
  }
}