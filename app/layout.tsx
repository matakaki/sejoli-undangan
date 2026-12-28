import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/cormorant-garamond/wght.css";
import "@fontsource-variable/cormorant-garamond/wght-italic.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Sejoli — Undangan Pernikahan Digital", template: "%s | Sejoli" },
  description: "Buat undangan pernikahan digital personal, bagikan lewat WhatsApp, dan kelola RSVP dalam satu tempat.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body>{children}</body></html>;
}
