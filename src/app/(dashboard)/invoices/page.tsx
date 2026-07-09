import Header from "@/components/layout/Header";
import InvoicesContent from "@/components/invoices/InvoicesContent";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata = { title: "الفواتير" };

export default async function InvoicesPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="الفواتير السابقة" />
      <div className="flex-1 p-6 overflow-auto">
        <InvoicesContent />
      </div>
    </div>
  );
}
