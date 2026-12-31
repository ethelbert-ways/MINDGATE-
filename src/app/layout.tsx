import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindGate — Understand. Develop. Demonstrate.",
  description:
    "A thoughtful environment for understanding demonstrated thinking capabilities and developing human potential."
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
