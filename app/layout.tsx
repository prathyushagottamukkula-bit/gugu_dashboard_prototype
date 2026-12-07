import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SETUP_KEY, THEME_KEY, VISIT_KEY } from "@/lib/client";
import { STEPS } from "@/lib/gugu";

export const metadata: Metadata = {
  title: "GUGU AI – Overview",
  description: "GUGU AI interview copilot and shadow friend dashboard",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Runs before first paint, so the saved light/dark choice, the compact hero for
// returning visitors and the hidden setup strip for people who have finished
// setup are all in place when the page first appears.
const allStepsDone = STEPS.map((s) => `s.${s.id}===true`).join("&&");
const themeScript = `try{var d=document.documentElement,t=localStorage.getItem('${THEME_KEY}');if(t)d.setAttribute('data-theme',t);if(localStorage.getItem('${VISIT_KEY}'))d.setAttribute('data-returning','');var s=JSON.parse(localStorage.getItem('${SETUP_KEY}'));if(s&&${allStepsDone})d.setAttribute('data-set-up','')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
