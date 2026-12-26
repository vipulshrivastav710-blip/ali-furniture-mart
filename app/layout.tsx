import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "ALI FURNITURE MART — Furniture That Makes Your House a Home",
    template: "%s | ALI FURNITURE MART",
  },
  description:
    "Bespoke solid walnut, travertine, and ivory upholstered furniture crafted by Azhar Ali. Timeless luxury pieces for living rooms, dining spaces, bedrooms, and executive studies.",
  keywords: [
    "Ali Furniture Mart",
    "Azhar Ali",
    "luxury furniture",
    "walnut furniture",
    "bespoke furniture",
    "modern living room furniture",
    "solid wood dining table",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${jakarta.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-[#FAF6F0] font-sans text-[#2D1B12] antialiased">
        {children}
      </body>
    </html>
  );
}
