import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import SessionProvider from "@/components/providers/SessionProvider";
import { SidebarProvider } from "@/components/layout/SidebarContext";
import DashboardMain from "@/components/layout/DashboardMain";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <SessionProvider session={session}>
      <SidebarProvider>
        <div className="flex h-screen overflow-hidden">
          <Sidebar />
          {/* Main content - offset for sidebar */}
          <DashboardMain>
            {children}
          </DashboardMain>
        </div>
      </SidebarProvider>
    </SessionProvider>
  );
}
