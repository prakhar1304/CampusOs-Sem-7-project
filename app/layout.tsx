import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans, Nunito_Sans } from "next/font/google";
import "./globals.css";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", weight: ["400", "500", "600", "700", "800"] });
const sans = DM_Sans({ subsets: ["latin"], variable: "--font-sans" });
const round = Nunito_Sans({ subsets: ["latin"], variable: "--font-round" });

export const metadata: Metadata = {
  title: { default: "Campus OS — level up your placement journey", template: "%s · Campus OS" },
  description: "Campus OS connects students, the college placement cell and recruiters: rankings, coding analytics, P2P challenges, sheets and hiring pipelines.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${round.variable}`}>
      <body>{children}</body>
    </html>
  );
}
