import type { Metadata } from "next";
import { Baloo_2, Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";

const display = Baloo_2({
  variable: "--font-baloo",
  subsets: ["vietnamese", "latin"],
});

const body = Be_Vietnam_Pro({
  variable: "--font-body",
  subsets: ["vietnamese", "latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Thương Vụ Rau Củ — Bảng giá",
  description: "Bảng giá chung cho board game Thương Vụ Rau Củ",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Browser extensions (dark mode, translators) add classes to <html> before hydration.
  return (
    <html lang="vi" suppressHydrationWarning className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
