import Header from "@/components/layout/Header";
import DevicesPageContent from "@/components/devices/DevicesPageContent";

export const metadata = { title: "إدارة الأجهزة" };

export default function DevicesPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="إدارة الأجهزة" />
      <div className="flex-1 p-6 overflow-auto">
        <DevicesPageContent />
      </div>
    </div>
  );
}
