import Header from "@/components/layout/Header";
import SessionsContent from "@/components/sessions/SessionsContent";

export const metadata = { title: "سجل الجلسات" };

export default function SessionsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="سجل الجلسات" />
      <div className="flex-1 p-6 overflow-auto">
        <SessionsContent />
      </div>
    </div>
  );
}
