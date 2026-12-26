import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import { PRODUCT } from "@/lib/brand";
import "./globals.css";

// One variable family for everything. Its width axis gives us wide titles and
// narrow codes without loading a second typeface.
const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin", "latin-ext"], axes: ["wdth"] });

export const metadata: Metadata = {
  title: { default: PRODUCT, template: `%s | ${PRODUCT}` },
  description: "ERP for FMCG and e-commerce: buying, stock and sales across warehouses and channels",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${archivo.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-sm">{children}</body>
    </html>
  );
}
