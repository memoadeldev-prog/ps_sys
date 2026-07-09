import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Session from "@/models/Session";
import Product from "@/models/Product";
import { auth } from "@/lib/auth";

export async function POST(request: Request) {
  const authSession = await auth();
  if (!authSession) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  try {
    await dbConnect();
    const body = await request.json();
    const { orderItems, discount, discountType } = body;

    let orderTotal = 0;
    const finalOrderItems = [];

    // Verify stock and prepare order items
    for (const item of orderItems) {
      const product = await Product.findById(item.productId);
      if (!product) return NextResponse.json({ error: `المنتج غير موجود` }, { status: 404 });
      if (product.stock < item.quantity) {
        return NextResponse.json({ error: `المخزون غير كافٍ للمنتج: ${product.name}` }, { status: 400 });
      }

      const itemTotal = product.price * item.quantity;
      orderTotal += itemTotal;
      finalOrderItems.push({
        product: product._id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: product.price,
        total: itemTotal,
      });
    }

    // Calculate discount
    let discountAmount = 0;
    const disc = discount || 0;
    const discType = discountType || "FIXED";
    if (discType === "PERCENTAGE") {
      discountAmount = orderTotal * (disc / 100);
    } else {
      discountAmount = disc;
    }

    const totalAmount = Math.max(0, orderTotal - discountAmount);

    // Create completed session of type CAFE
    const session = await Session.create({
      type: "CAFE",
      startTime: new Date(),
      endTime: new Date(),
      pricePerHour: 0,
      sessionPrice: 0,
      discount: disc,
      discountType: discType,
      orderItems: finalOrderItems,
      orderTotal: orderTotal,
      totalAmount: totalAmount,
      status: "COMPLETED",
      createdBy: authSession.user.id,
      notes: "فاتورة بيع مباشر كافيه",
    });

    // Deduct stock
    for (const item of finalOrderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    // Emit socket event
    if ((global as any).io) {
      (global as any).io.emit("sessions_updated");
      (global as any).io.emit("notification", {
        title: "طلب كافيه جديد",
        body: `تم تسجيل فاتورة كافيه بقيمة ${totalAmount} ج.م`,
        type: "success"
      });
    }

    return NextResponse.json(session, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في تسجيل الطلب";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
