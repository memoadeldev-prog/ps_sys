import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Session from "@/models/Session";
import Device from "@/models/Device";
import Customer from "@/models/Customer";
import { auth } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const query: any = status ? { status } : {};

    const sessions = await Session.find(query)
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json(sessions);
  } catch {
    return NextResponse.json({ error: "فشل في جلب الجلسات" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authSession = await auth();
  if (!authSession) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  try {
    await dbConnect();
    const body = await request.json();
    const { deviceId, customerId, type, pricePerHour, matchPrice, discount, discountType, notes, gameType } = body;

    // Get device info
    const device = await Device.findById(deviceId);
    if (!device) return NextResponse.json({ error: "الجهاز غير موجود" }, { status: 404 });
    if (device.status === "BUSY") return NextResponse.json({ error: "الجهاز مشغول" }, { status: 400 });

    // Calculate session price
    let sessionPrice = 0;
    if (type === "HOURLY") sessionPrice = pricePerHour || device.pricePerHour;
    if (type === "HALF_HOUR") sessionPrice = (pricePerHour || device.pricePerHour) / 2;
    // For OPEN and MATCH, sessionPrice is calculated at the end of the session.

    let customerName: string | undefined;
    if (customerId) {
      const customer = await Customer.findById(customerId);
      customerName = customer?.name;
    }

    const session = await Session.create({
      device: deviceId,
      deviceNumber: device.number,
      deviceType: device.type,
      customer: customerId || undefined,
      customerName,
      type,
      gameType,
      startTime: new Date(),
      pricePerHour: pricePerHour || device.pricePerHour,
      matchPrice: matchPrice || device.matchPrice || 20,
      sessionPrice,
      discount: discount || 0,
      discountType: discountType || "FIXED",
      orderItems: [],
      orderTotal: 0,
      totalAmount: sessionPrice,
      status: "ACTIVE",
      createdBy: authSession.user.id,
      notes,
    });

    // Update device status to BUSY
    await Device.findByIdAndUpdate(deviceId, { status: "BUSY" });

    // Emit socket event
    if ((global as any).io) {
      (global as any).io.emit("sessions_updated");
      (global as any).io.emit("notification", {
        title: "جلسة جديدة",
        body: `تم بدء جلسة جديدة على جهاز ${device.number}`,
        type: "info"
      });
    }

    return NextResponse.json(session, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في إنشاء الجلسة";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
