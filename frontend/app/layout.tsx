import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Smart Grid Monitor",
  description: "Real-time Nigerian power grid monitoring system",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-grid-dark text-grid-ice min-h-screen">
        {children}
      </body>
    </html>
  );
}