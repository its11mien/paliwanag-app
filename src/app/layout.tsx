import { Suspense } from "react";
import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import Script from "next/script";
import { FooterView } from "@/features/Footer/view/FooterView";
import { HeaderView } from "@/features/Header/view/HeaderView";
import { ENV_CONSTANTS } from "@/shared/constants/env.constants";
import { THEME_CONSTANTS } from "@/shared/constants/theme.constants";
import { MainLayout } from "@/shared/layouts/MainLayout";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(ENV_CONSTANTS.SITE_URL),
  title: "Paliwanag — Understand any repo well enough to explain it",
  description:
    "Static-first, BYOK open-source developer tool that scans high-signal GitHub repository files and generates structured What / How / Why interview notes.",
  icons: {
    icon: "/paliwanag_logo.svg",
    shortcut: "/paliwanag_logo.svg",
    apple: "/paliwanag_logo.svg",
  },
  openGraph: {
    title: "Paliwanag — Understand any repo well enough to explain it",
    description:
      "Paste a GitHub URL and get verified What / How / Why talking points, an interactive data-flow diagram, and interview Q&A practice from your real code.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Paliwanag" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Paliwanag — Understand any repo well enough to explain it",
    description:
      "Paste a GitHub URL and get What / How / Why talking points from your real code.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${inter.variable} ${jetbrainsMono.variable} min-h-full antialiased`}
      suppressHydrationWarning
    >
      <body
        className="min-h-full flex flex-col bg-background text-foreground font-sans text-base leading-relaxed"
        suppressHydrationWarning
      >
        <Script id="theme-init" strategy="beforeInteractive">
          {THEME_CONSTANTS.INIT_SCRIPT}
        </Script>
        <MainLayout
          header={
            <Suspense
              fallback={
                <header className="sticky top-0 z-50 h-16 w-full border-b border-line bg-background" />
              }
            >
              <HeaderView />
            </Suspense>
          }
          footer={<FooterView />}
        >
          {children}
        </MainLayout>
      </body>
    </html>
  );
}
