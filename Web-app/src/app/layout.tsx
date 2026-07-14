import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import MQTTProvider from "@/components/MQTTProvider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BMS Monitoring | LTC3300-2",
  description: "Real-time Battery Management System Dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        <MQTTProvider>
          {children}
        </MQTTProvider>
      </body>
    </html>
  );
}
