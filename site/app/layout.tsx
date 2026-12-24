import type { Metadata, Viewport } from "next";
import { Figtree, Marcellus } from "next/font/google";

import "./site.css";
import { Footer, Header } from "@/ui/shell";

const display = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-display" });
const text = Figtree({ subsets: ["latin"], variable: "--font-text" });

const title = "Production Credit Risk: the model said nothing had changed";
const description = "What happens to a credit model after launch: 3,000 real applicants, a hidden rise in defaults, and the checks that decide whether a new model gets to replace the old one.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3300"),
  title: { default: title, template: "%s | Production Credit Risk" },
  description,
  openGraph: { title, description, siteName: "Production Credit Risk", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
};
export const viewport: Viewport = { themeColor: "#1c0c04" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
