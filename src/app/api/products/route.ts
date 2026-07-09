import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Product from "@/models/Product";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    await dbConnect();
    const products = await Product.find({ isAvailable: true }).sort({ category: 1, name: 1 });
    return NextResponse.json(products);
  } catch {
    return NextResponse.json({ error: "فشل في جلب المنتجات" }, { status: 500 });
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
    const product = await Product.create(body);
    return NextResponse.json(product, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في إضافة المنتج";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
