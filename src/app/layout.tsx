import type { Metadata, Viewport } from "next";
import { Fraunces, DM_Sans, Noto_Sans_Telugu } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const notoTelugu = Noto_Sans_Telugu({
  subsets: ["telugu"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-telugu",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Margam — AP & TG EAPCET Study Companion",
    template: "%s | Margam",
  },
  description:
    "Independent bilingual study companion for AP and Telangana Engineering EAPCET aspirants. Practise Maths, Physics and Chemistry in English and Telugu.",
  metadataBase: new URL(
    process.env.TRUSTED_APP_ORIGIN ?? "http://localhost:3000"
  ),
  openGraph: {
    title: "Margam — Start with one question.",
    description:
      "Independent bilingual study companion for AP & TG Engineering EAPCET aspirants.",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Margam — AP & TG EAPCET Study Companion",
    description:
      "Practise Maths, Physics and Chemistry in English and Telugu.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1320" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${dmSans.variable} ${notoTelugu.variable}`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        {/* Inline FOUC-prevention script for persisted theme override */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;}}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
