import type { Metadata, Viewport } from "next";
import { Tajawal } from "next/font/google";
import "./globals.css";

const tajawal = Tajawal({
  subsets: ["arabic"],
  weight: ["200", "300", "400", "500", "700", "800", "900"],
  variable: "--font-tajawal",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "نظام إدارة محل البلايستيشن",
    template: "%s | PS Cafe Manager",
  },
  description: "نظام إدارة شامل لمحلات البلايستيشن والكافيه - إدارة الأجهزة، الجلسات، المبيعات والتقارير",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "PS Cafe",
  },
};

export const viewport: Viewport = {
  themeColor: "#7c3aed",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={tajawal.variable}>
      <body className="bg-gray-950 text-gray-100 antialiased font-tajawal">
        {children}
      </body>
    </html>
  );
}
