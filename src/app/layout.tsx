import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Kunal OS",
    template: "%s | Kunal OS",
  },
  description:
    "Personal learning workspace for subjects, sections, topics, notes, and reviews.",
  robots: {
    index: false,
    follow: false,
  },
};

const THEME_INIT_SCRIPT = `try{var v=localStorage.getItem("color-scheme");if(v==="light"||v==="dark"){document.querySelector('meta[name="color-scheme"]').setAttribute("content",v);}}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--ds-surface)] text-[var(--ds-text)]">
        {children}
      </body>
    </html>
  );
}
