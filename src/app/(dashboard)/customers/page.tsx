import Header from "@/components/layout/Header";
import CustomersContent from "@/components/customers/CustomersContent";

export const metadata = { title: "العملاء" };

export default function CustomersPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="إدارة العملاء" />
      <div className="flex-1 p-6 overflow-auto">
        <CustomersContent />
      </div>
    </div>
  );
}
