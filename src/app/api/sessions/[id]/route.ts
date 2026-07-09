import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Session from "@/models/Session";
import Device from "@/models/Device";
import Customer from "@/models/Customer";
import Product from "@/models/Product";
import { auth } from "@/lib/auth";

// End session
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authSession = await auth();
  if (!authSession) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  try {
    await dbConnect();
    const body = await request.json();
    const { id } = await params;
    const { action, orderItem, discount, discountType, targetDeviceId, matchCount } = body;

    const session = await Session.findById(id);
    if (!session) return NextResponse.json({ error: "الجلسة غير موجودة" }, { status: 404 });
    if (session.status !== "ACTIVE") return NextResponse.json({ error: "الجلسة منتهية" }, { status: 400 });

    // Add cafe order item
    if (action === "ADD_ORDER") {
      const product = await Product.findById(orderItem.productId);
      if (!product) return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
      if (product.stock < orderItem.quantity) return NextResponse.json({ error: "المخزون غير كافٍ" }, { status: 400 });

      const item = {
        product: product._id,
        productName: product.name,
        quantity: orderItem.quantity,
        unitPrice: product.price,
        total: product.price * orderItem.quantity,
      };

      session.orderItems.push(item as unknown as typeof session.orderItems[0]);
      session.orderTotal += item.total;

      // Reduce stock
      await Product.findByIdAndUpdate(product._id, { $inc: { stock: -orderItem.quantity } });
    }

    // Transfer to another device
    if (action === "TRANSFER") {
      const targetDevice = await Device.findById(targetDeviceId);
      if (!targetDevice || targetDevice.status !== "AVAILABLE") {
        return NextResponse.json({ error: "الجهاز المستهدف غير متاح" }, { status: 400 });
      }
      // Free old device
      await Device.findByIdAndUpdate(session.device, { status: "AVAILABLE" });
      // Occupy new device
      await Device.findByIdAndUpdate(targetDeviceId, { status: "BUSY" });
      session.device = targetDevice._id as unknown as typeof session.device;
      session.deviceNumber = targetDevice.number;
      session.deviceType = targetDevice.type;
    }

    // Update discount
    if (action === "SET_DISCOUNT") {
      session.discount = discount || 0;
      session.discountType = discountType || "FIXED";
    }

    // End session
    if (action === "END") {
      const endTime = new Date();
      const durationMs = endTime.getTime() - session.startTime.getTime();
      const durationMinutes = Math.ceil(durationMs / 1000 / 60);

      session.endTime = endTime;
      session.durationMinutes = durationMinutes;
      session.status = "COMPLETED";

      // Calculate final session price for OPEN sessions
      if (session.type === "OPEN") {
        session.sessionPrice = (durationMinutes / 60) * session.pricePerHour;
      } else if (session.type === "MATCH") {
        const finalMatchCount = matchCount || 1;
        session.matchCount = finalMatchCount;
        session.sessionPrice = finalMatchCount * (session.matchPrice || 20);
      }

      // Apply discount
      const rawTotal = session.sessionPrice + session.orderTotal;
      let discountAmount = 0;
      if (session.discountType === "PERCENTAGE") {
        discountAmount = rawTotal * (session.discount / 100);
      } else {
        discountAmount = session.discount;
      }
      session.totalAmount = Math.max(0, rawTotal - discountAmount);

      // Update device
      await Device.findByIdAndUpdate(session.device, { status: "AVAILABLE" });

      if ((global as any).io) {
        (global as any).io.emit("sessions_updated");
        (global as any).io.emit("notification", {
          title: "جلسة منتهية",
          body: `تم إنهاء الجلسة على جهاز رقم ${session.deviceNumber}`,
          type: "success"
        });
      }

      // Update customer stats
      if (session.customer) {
        const pointsEarned = Math.floor(session.totalAmount / 10);
        await Customer.findByIdAndUpdate(session.customer, {
          $inc: {
            totalVisits: 1,
            totalSpent: session.totalAmount,
            points: pointsEarned,
          },
        });
      }
    }

    // Recalculate total for non-END actions
    if (action !== "END") {
      const rawTotal = session.sessionPrice + session.orderTotal;
      let discountAmount = 0;
      if (session.discountType === "PERCENTAGE") {
        discountAmount = rawTotal * (session.discount / 100);
      } else {
        discountAmount = session.discount;
      }
      session.totalAmount = Math.max(0, rawTotal - discountAmount);
    }

    await session.save();
    return NextResponse.json(session);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في تحديث الجلسة";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await dbConnect();
    const { id } = await params;
    const session = await Session.findById(id).populate("customer", "name phone points");
    if (!session) return NextResponse.json({ error: "الجلسة غير موجودة" }, { status: 404 });
    return NextResponse.json(session);
  } catch {
    return NextResponse.json({ error: "فشل في جلب الجلسة" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authSession = await auth();
  if (!authSession || authSession.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    await dbConnect();
    const { id } = await params;
    const session = await Session.findById(id);
    if (!session) return NextResponse.json({ error: "الجلسة غير موجودة" }, { status: 404 });

    // Ensure we free the device if it's active
    if (session.status === "ACTIVE" && session.type !== "CAFE") {
      await Device.findByIdAndUpdate(session.device, { status: "AVAILABLE" });
      if ((global as any).io) {
        (global as any).io.emit("sessions_updated");
      }
    }

    await Session.findByIdAndDelete(id);
    return NextResponse.json({ message: "تم حذف الجلسة بنجاح" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في حذف الجلسة";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
