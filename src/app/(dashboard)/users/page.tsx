import Header from "@/components/layout/Header";
import UsersContent from "@/components/users/UsersContent";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "المستخدمون" };

export default async function UsersPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/");
  }
  return (
    <div className="flex flex-col h-full">
      <Header title="إدارة المستخدمين" />
      <div className="flex-1 p-6 overflow-auto">
        <UsersContent />
      </div>
    </div>
  );
}
