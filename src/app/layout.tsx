import type { Metadata } from "next";
import { Cormorant_Garamond, Noto_Sans_Myanmar, Plus_Jakarta_Sans } from "next/font/google";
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

const notoMyanmar = Noto_Sans_Myanmar({
  subsets: ["myanmar"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-myanmar",
  display: "swap",
});

export const metadata: Metadata = {
  title: "မေးကြည့် (May Kyi) — ခေတ်မီ တားရော့ဗေဒင် | အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး",
  description:
    "မေးကြည့် (May Kyi) တားရော့ဗေဒင် — အချစ်ရေး၊ ပညာရေးနှင့် စီးပွားရေး မေးခွန်းများအတွက် တစ်ကတ် (၅,၀၀၀ ကျပ်) နှင့် သုံးကတ် (၁၀,၀၀၀ ကျပ်) ဟောစာတမ်းများကို KBZPay၊ WavePay နှင့် AYA Pay ဖြင့် ချက်ချင်း ကြည့်ရှုလိုက်ပါ။",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="my"
      className={`${cormorant.variable} ${jakarta.variable} ${notoMyanmar.variable} dark`}
    >
      <body className="font-sans antialiased text-[#f7f3ea] selection:bg-[#e2c285]/30 selection:text-[#f8ecd2] leading-relaxed">
        {children}
      </body>
    </html>
  );
}
