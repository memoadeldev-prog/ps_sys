import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "غير مصرح" }, { status: 403 });
  }

  try {
    await dbConnect();
    const { id } = await params;
    const body = await request.json();
    
    if (body.password) {
      body.password = await bcrypt.hash(body.password, 12);
    } else {
      delete body.password; // Don't overwrite if empty
    }

    const user = await User.findByIdAndUpdate(id, body, { new: true }).select("-password");
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({ error: "فشل في تحديث المستخدم" }, { status: 500 });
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
    // Don't allow deleting yourself
    if (id === session.user.id) {
      return NextResponse.json({ error: "لا يمكنك حذف حسابك الحالي" }, { status: 400 });
    }
    
    await User.findByIdAndDelete(id);
    return NextResponse.json({ message: "تم الحذف" });
  } catch {
    return NextResponse.json({ error: "فشل في حذف المستخدم" }, { status: 500 });
  }
}
