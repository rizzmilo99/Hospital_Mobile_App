import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title:
    "MedLedger CarePulse | Multi-Hospital EHR, Remote Patient Labs & Consent Transfer Network",
  description:
    "Customizable multi-hospital clinical record platform with clearance-based doctor access, joint physician consultations, remote patient lab report downloads, and patient-approved inter-hospital database transfers.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F8FAFC] text-[#0F172A] antialiased selection:bg-teal-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
