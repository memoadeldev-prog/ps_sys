import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Category from "@/models/Category";
import { auth } from "@/lib/auth";

export async function GET() {
  try {
    await dbConnect();
    const categories = await Category.find().sort({ createdAt: 1 });
    return NextResponse.json(categories);
  } catch {
    return NextResponse.json({ error: "فشل في جلب الفئات" }, { status: 500 });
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
    const category = await Category.create(body);
    return NextResponse.json(category, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "فشل في إضافة الفئة";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
