import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Arcana MM — Modern Tarot Readings | Love, Education & Business",
  description:
    "Ask your question about Love, Education, or Business and receive a personalized 3-card Tarot reading for 10,000 MMK with KBZPay, WavePay & AYA Pay.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${jakarta.variable} dark`}>
      <body className="font-sans antialiased text-[#f7f3ea] selection:bg-[#e2c285]/30 selection:text-[#f8ecd2]">
        {children}
      </body>
    </html>
  );
}
