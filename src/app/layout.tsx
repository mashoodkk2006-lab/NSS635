import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "NSS Unit 635 | Al Azhar College of Engineering and Technology",
    template: "%s | NSS Unit 635",
  },
  description:
    "Official Executive Committee Digital Portfolio Platform for NSS Unit 635, Al Azhar College of Engineering and Technology.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#163A2C",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${plusJakarta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#F7F5F0] text-[#1E2421] selection:bg-[#163A2C] selection:text-[#F7F5F0]">
        {children}
      </body>
    </html>
  );
}
