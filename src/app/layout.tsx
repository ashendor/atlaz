import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import "@copilotkit/react-ui/styles.css";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ATLAZ — AI-native supply chain finance",
  description:
    "Coordinate buyers, suppliers, and funders with enterprise-grade onboarding, compliance orchestration, and program intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    /* App shell: full-height root; routes (e.g. `/workspace`) own overflow — see `workspace/layout`. */
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistMono.variable} h-full min-h-0 scroll-smooth antialiased`}
    >
      <body className="min-h-full font-sans text-foreground">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
