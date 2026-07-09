import Header from "@/components/layout/Header";
import InventoryContent from "@/components/inventory/InventoryContent";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "تقرير المخزون" };

export default async function InventoryPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="تقرير المخزون المباشر" />
      <div className="flex-1 p-6 overflow-auto">
        <InventoryContent />
      </div>
    </div>
  );
}
