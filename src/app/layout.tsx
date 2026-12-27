import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { PRODUCT } from "@/lib/brand";
import "./globals.css";

/* One variable family; its width axis covers titles and codes. */
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: PRODUCT, template: `%s | ${PRODUCT}` },
  description: "A customisable ERP: buying, stock and sales in one system, with roles and approvals",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-sm">{children}</body>
    </html>
  );
}
