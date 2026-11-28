import type { Metadata } from "next";
import "./globals.css";


export const metadata: Metadata = {
  metadataBase: new URL("https://fastcart-inventory-client.vercel.app"),

  title: {
    default: "FastCart – Inventory & Sales Management",
    template: "%s | FastCart",
  },

  description:
  "FastCart helps supermarkets and pharmacies manage inventory, track sales, monitor stock levels, manage employees and grow their businesses with ease.",

  applicationName: "FastCart",

  keywords: [
    "FastCart",
    "inventory management system",
    "supermarket management software",
    "pharmacy inventory software",
    "stock management",
    "sales management",
    "POS system",
    "business management software",
  ],

  openGraph: {
    title: "FastCart – Inventory & Sales Management",
    description:
      "Simplify inventory, sales, stock tracking and employee management with FastCart.",
    url: "https://fastcart-inventory-client.vercel.app",
    siteName: "FastCart",
    locale: "en_NG",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "FastCart – Inventory & Sales Management",
    description:
      "Manage inventory, sales and your business operations with FastCart.",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
