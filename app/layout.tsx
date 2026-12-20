import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AuthButton } from "@/components/AuthButton";

export const metadata: Metadata = {
  title: "Kjøpsjekk – er annonsen verdt det?",
  description:
    "Lim inn en annonse fra finn.no eller tise.com og få en rolig, AI-basert vurdering før du kjøper.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nb">
      <body className="min-h-screen">
        <header className="border-b border-neutral-800/80">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <a href="/" className="font-semibold tracking-tight">
              Kjøpsjekk
            </a>
            <AuthButton />
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
