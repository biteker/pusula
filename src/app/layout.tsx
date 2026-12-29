import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pusula — Matematik & LGS Yol Arkadaşı",
  description: "7. sınıftan LGS'ye aile içi çalışma planı, soru kutusu ve konu ustalığı",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Pusula",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0f766e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="min-h-dvh bg-[#faf8f5] text-stone-900 antialiased selection:bg-teal-100 selection:text-teal-900">
        {children}
      </body>
    </html>
  );
}
