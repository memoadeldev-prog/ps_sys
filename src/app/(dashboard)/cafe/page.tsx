import Header from "@/components/layout/Header";
import CafeContent from "@/components/cafe/CafeContent";

export const metadata = { title: "الكافيه والمشروبات" };

export default function CafePage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="الكافيه والمشروبات" />
      <div className="flex-1 p-6 overflow-auto">
        <CafeContent />
      </div>
    </div>
  );
}
