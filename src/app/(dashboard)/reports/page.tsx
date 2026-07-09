import Header from "@/components/layout/Header";
import ReportsContent from "@/components/reports/ReportsContent";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "التقارير" };

export default async function ReportsPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="التقارير والإحصائيات" />
      <div className="flex-1 p-6 overflow-auto">
        <ReportsContent />
      </div>
    </div>
  );
}
