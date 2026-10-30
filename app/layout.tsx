import type { Metadata, Viewport } from "next";
import { Caveat, Hanken_Grotesk } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

const DESCRIPTION =
  "Learn German from A1 with an AI tutor, your own vocabulary and quizzes built from your mistakes.";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: { default: "Lang Buddy", template: "%s · Lang Buddy" },
  description: DESCRIPTION,
  openGraph: {
    title: "Lang Buddy",
    description: DESCRIPTION,
    siteName: "Lang Buddy",
    type: "website",
  },
  twitter: { card: "summary_large_image", title: "Lang Buddy", description: DESCRIPTION },
};

export const viewport: Viewport = {
  // Lets the layout use the phone safe-area insets (the home-indicator strip under the bottom bar).
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFBF9" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1110" },
  ],
};

// One typeface for the whole app, English and German alike. Heavy weights for headings, regular for reading.
const sans = Hanken_Grotesk({
  variable: "--font-sans",
  display: "swap",
  subsets: ["latin", "latin-ext"],
});

// Handwriting for the lesson board only. Not preloaded: it downloads when a board is first shown.
const hand = Caveat({
  variable: "--font-hand",
  weight: ["500", "700"],
  display: "swap",
  preload: false,
  subsets: ["latin", "latin-ext"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${sans.variable} ${hand.variable} antialiased`} suppressHydrationWarning>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
