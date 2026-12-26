import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import Script from "next/script";
import { FooterView } from "@/features/Footer/view/FooterView";
import { HeaderView } from "@/features/Header/view/HeaderView";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { MainLayout } from "@/shared/layouts/MainLayout";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Paliwanag — Turn Any GitHub Repo Into Interview Notes",
  description:
    "Static-first, BYOK developer tool that scans high-signal repo files and generates structured What / How / Why interview notes.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground font-sans"
        suppressHydrationWarning
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_CONSTANTS.INIT_SCRIPT}
        </Script>
        <MainLayout header={<HeaderView />} footer={<FooterView />}>
          {children}
        </MainLayout>
      </body>
    </html>
  );
}
