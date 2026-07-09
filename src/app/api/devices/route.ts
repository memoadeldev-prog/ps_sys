import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Device from "@/models/Device";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    await dbConnect();
    const devices = await Device.find().sort({ number: 1 });
    return NextResponse.json(devices);
  } catch {
    return NextResponse.json({ error: "فشل في جلب الأجهزة" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    await dbConnect();
    const body = await request.json();
    const device = await Device.create(body);
    return NextResponse.json(device, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في إضافة الجهاز";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
