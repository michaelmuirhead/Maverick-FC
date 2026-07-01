import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Maverick FC",
  description: "Climb the pyramid. Football club management sim.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#101418",
};

// Weekly batch sim can take a while with two full tiers of fixtures.
export const maxDuration = 60;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
