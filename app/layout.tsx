import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SONORA — Feel the Sound. Live the Moment.",
  description: "Discover unforgettable live experiences, festivals, concerts and events with SONORA.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
