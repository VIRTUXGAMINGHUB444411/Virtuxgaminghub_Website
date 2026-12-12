import { NextRequest, NextResponse } from "next/server";
import { CafeError } from "@/lib/cafe/domain";
import { gatewayWebhook } from "@/lib/cafe/gateway";

export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    const raw = await request.text();
    if (raw.length > 1000000) return NextResponse.json({ error: "Request too large." }, { status: 413 });
    gatewayWebhook(raw, request.headers.get("x-razorpay-signature") || "");
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof CafeError) return NextResponse.json({ error: error.message }, { status: error.status });
    console.error(error);
    return NextResponse.json({ error: "The payment event could not be processed." }, { status: 500 });
  }
}
