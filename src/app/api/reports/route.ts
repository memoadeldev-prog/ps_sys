import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Session from "@/models/Session";

export async function GET(request: Request) {
  try {
    await dbConnect();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "daily";
    const dateStr = searchParams.get("date") || new Date().toISOString().split("T")[0];

    const date = new Date(dateStr);
    let startDate: Date;
    let endDate: Date;

    if (type === "daily") {
      startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate = new Date(date.getFullYear(), date.getMonth(), 1);
      endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    const sessions = await Session.find({
      status: "COMPLETED",
      createdAt: { $gte: startDate, $lte: endDate },
    }).lean();

    // Aggregate stats
    const totalRevenue = sessions.reduce((s, sess) => s + (sess.totalAmount || 0), 0);
    const sessionRevenue = sessions.reduce((s, sess) => s + (sess.sessionPrice || 0), 0);
    const cafeRevenue = sessions.reduce((s, sess) => s + (sess.orderTotal || 0), 0);
    const totalSessions = sessions.length;
    const totalDiscount = sessions.reduce((s, sess) => s + (sess.discount || 0), 0);

    // Top devices
    const deviceMap = new Map<number, { count: number; revenue: number }>();
    for (const s of sessions) {
      const key = s.deviceNumber || 0;
      const cur = deviceMap.get(key) || { count: 0, revenue: 0 };
      deviceMap.set(key, { count: cur.count + 1, revenue: cur.revenue + (s.totalAmount || 0) });
    }
    const topDevices = Array.from(deviceMap.entries())
      .map(([deviceNumber, data]) => ({ deviceNumber, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top products
    const productMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const s of sessions) {
      for (const item of (s.orderItems || [])) {
        const key = item.productName;
        const cur = productMap.get(key) || { name: key, qty: 0, revenue: 0 };
        productMap.set(key, { name: key, qty: cur.qty + item.quantity, revenue: cur.revenue + item.total });
      }
    }
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    // Hourly breakdown (for daily)
    const hourlyData: { hour: string; revenue: number; sessions: number }[] = [];
    if (type === "daily") {
      for (let h = 8; h <= 24; h++) {
        const hourSessions = sessions.filter((s) => {
          const hour = new Date(s.createdAt!).getHours();
          return hour === h % 24;
        });
        hourlyData.push({
          hour: `${h % 24}:00`,
          revenue: hourSessions.reduce((sum, s) => sum + (s.totalAmount || 0), 0),
          sessions: hourSessions.length,
        });
      }
    }

    return NextResponse.json({
      totalRevenue,
      sessionRevenue,
      cafeRevenue,
      totalSessions,
      totalDiscount,
      topDevices,
      topProducts,
      hourlyData,
      sessions: sessions.slice(0, 20),
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "فشل في جلب التقارير" }, { status: 500 });
  }
}
