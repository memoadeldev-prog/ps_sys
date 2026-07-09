import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import Device from "@/models/Device";
import { auth } from "@/lib/auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  try {
    await dbConnect();
    const body = await request.json();
    const { id } = await params;
    const device = await Device.findByIdAndUpdate(id, body, { new: true });
    if (!device) return NextResponse.json({ error: "الجهاز غير موجود" }, { status: 404 });
    return NextResponse.json(device);
  } catch {
    return NextResponse.json({ error: "فشل في تحديث الجهاز" }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    await dbConnect();
    const { id } = await params;
    await Device.findByIdAndDelete(id);
    return NextResponse.json({ message: "تم حذف الجهاز" });
  } catch {
    return NextResponse.json({ error: "فشل في حذف الجهاز" }, { status: 500 });
  }
}
