import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { Providers } from "@/components/layout/Providers";
import { ProfileProvider } from "@/components/profile/ProfileProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HideOn } from "@/components/layout/HideOn";
import { TvMode } from "@/components/layout/TvMode";
import { TvKeyboard } from "@/components/layout/TvKeyboard";
import { SupportWidget } from "@/components/support/SupportWidget";
import { site } from "@/config/site";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const manrope = Manrope({ subsets: ["latin"], variable: "--font-display", display: "swap", weight: ["500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: { default: `${site.name} — ${site.tagline}`, template: `%s | ${site.name}` },
  description: site.description,
  metadataBase: new URL(site.baseUrl),
  openGraph: {
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
    type: "website",
    locale: "pt_BR",
    siteName: site.name,
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/brand/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/brand/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" }],
  },
  manifest: "/manifest.webmanifest",
  applicationName: site.name,
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: site.name },
};

export const viewport: Viewport = {
  themeColor: "#08090e",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{__html:`(function(){try{var t=localStorage.getItem('nyx-theme');if(t==='light'){document.documentElement.classList.add('light');document.documentElement.classList.remove('dark');}if(localStorage.getItem('nyx-lite')==='1'){document.documentElement.classList.add('lite');}}catch(e){}})();`}} />
      </head>
      <body className={`${inter.variable} ${manrope.variable} antialiased`}>
        <Providers>
          <ProfileProvider>
            <TvMode />
            <TvKeyboard />
            <div className="min-h-screen flex flex-col">
              <HideOn paths={["/", "/login", "/perfis"]}>
                <Header />
              </HideOn>
              <main className="flex-1">{children}</main>
              <HideOn paths={["/", "/login", "/perfis"]}>
                <Footer />
              </HideOn>
            </div>
            <SupportWidget />
          </ProfileProvider>
        </Providers>
        <Analytics />
      </body>
    </html>
  );
}
