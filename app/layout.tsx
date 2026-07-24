import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Garden Guide",
  description:
    "Tell us your zip code and what you want from your garden. We'll tell you what to plant, and when.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // No web fonts: Georgia and the system sans stack are everywhere, and skipping the
  // download keeps first paint fast on phone data in a garden.
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
