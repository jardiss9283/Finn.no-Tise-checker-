import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kjøpsjekk – er annonsen verdt det?",
  description: "Lim inn en annonse fra finn.no eller tise.com og få en rolig, AI-basert vurdering før du kjøper.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nb">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
