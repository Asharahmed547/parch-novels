import type { Metadata } from "next";
import { JetBrains_Mono, Lora, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { getSiteUrl } from "@/lib/seo";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Parch Novels — Free Web Novels & Serialized Fiction",
    template: "%s | Parch Novels",
  },
  description:
    "Discover and read captivating web novels, fantasy epics, romance, and serialized fiction for free on Parch Novels. Fast, distraction-free reading with multi-language translations.",
  keywords: [
    "web novels",
    "free novels online",
    "light novels",
    "serialized fiction",
    "Parch Novels",
    "read novels online",
  ],
  openGraph: {
    type: "website",
    siteName: "Parch Novels",
    title: "Parch Novels — Free Web Novels & Serialized Fiction",
    description:
      "Discover and read captivating web novels, fantasy epics, and serialized fiction for free on Parch Novels.",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Parch Novels — Free Web Novels & Serialized Fiction",
    description:
      "Discover and read captivating web novels, fantasy epics, and serialized fiction for free on Parch Novels.",
  },
  alternates: {
    canonical: siteUrl,
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('parch-site-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    var readerRaw = localStorage.getItem('parch-reader-prefs');
    if (readerRaw) {
      var readerPrefs = JSON.parse(readerRaw);
      if (readerPrefs && (readerPrefs.theme === 'light' || readerPrefs.theme === 'sepia' || readerPrefs.theme === 'dark')) {
        document.documentElement.dataset.readerTheme = readerPrefs.theme;
      }
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${plusJakarta.variable} ${lora.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-[var(--bg)] text-[var(--ink)]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
