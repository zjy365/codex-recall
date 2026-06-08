import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codex Session Finder",
  description: "Read-only local browser for Codex session history",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
