import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/outfit/latin-700.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/fraunces/latin-700.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-400.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-600.css";
import "@fontsource/noto-sans-gurmukhi/gurmukhi-700.css";
import { isDemoMode } from "@/lib/env";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Gurmukhi Quest", template: "%s | Gurmukhi Quest" },
  description: "A reading adventure that teaches Gurmukhi, one land at a time.",
};

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {isDemoMode() ? (
          <p className="demo-banner" data-storage="demo">
            Demo preview. This class stays in this browser until a database is connected.
          </p>
        ) : null}
        {children}
      </body>
    </html>
  );
}
