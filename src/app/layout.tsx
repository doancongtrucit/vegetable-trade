import type { Metadata, Viewport } from "next";
import { Baloo_2, Be_Vietnam_Pro } from "next/font/google";
import { LangProvider } from "@/i18n/LangProvider";
import { getLang } from "@/i18n/server";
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

const META = {
  vi: {
    title: "Thương Vụ Rau Củ — Bảng giá",
    description: "Bảng giá chung cho board game Thương Vụ Rau Củ",
  },
  en: {
    title: "Vegetable Stock — Price board",
    description: "A shared live price board for the Vegetable Stock board game",
  },
} as const;

export async function generateMetadata(): Promise<Metadata> {
  const m = META[await getLang()];
  return {
    title: m.title,
    description: m.description,
    applicationName: m.title,
    appleWebApp: { capable: true, title: m.title, statusBarStyle: "default" },
  };
}

export const viewport: Viewport = {
  themeColor: "#5b3a1e",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const lang = await getLang();
  // Browser extensions (dark mode, translators) add classes to <html> before hydration.
  return (
    <html lang={lang} suppressHydrationWarning className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LangProvider initial={lang}>{children}</LangProvider>
      </body>
    </html>
  );
}
