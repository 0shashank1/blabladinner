import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppProviders } from "@/components/providers/app-providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BlaBlaDinner",
    template: "%s | BlaBlaDinner",
  },
  description: "Find home-cooked dinners hosted by neighbours.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full`} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-full bg-bg text-text antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
