import Header from "@/components/layout/Header";
import DashboardContent from "@/components/dashboard/DashboardContent";

export const metadata = { title: "لوحة التحكم" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="لوحة التحكم" />
      <div className="flex-1 p-6 overflow-auto">
        <DashboardContent />
      </div>
    </div>
  );
}
