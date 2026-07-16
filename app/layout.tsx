import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import "./globals.css";

const baseMetadata: Metadata = {
  title: "클라리미니 운지 배우기",
  description: "숫자 1–8로 도부터 높은 도까지, 손가락 움직임을 보며 익히는 모바일 운지 학습 앱",
  applicationName: "클라리미니 운지",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "클라리미니 운지",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/icons/icon-192.png",
  },
};

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = (requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000")
    .split(",")[0]
    .trim();
  const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0].trim();
  const protocol = forwardedProtocol ?? (host.startsWith("localhost") ? "http" : "https");
  const origin = new URL(`${protocol}://${host}`);
  const socialImage = new URL("/og.png", origin).toString();

  return {
    ...baseMetadata,
    metadataBase: origin,
    openGraph: {
      title: "클라리미니 운지 배우기",
      description: "숫자 1–8로 손가락 움직임을 보며 도부터 높은 도까지 익혀요.",
      type: "website",
      locale: "ko_KR",
      images: [{ url: socialImage, width: 1200, height: 630, alt: "클라리미니 운지 배우기" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "클라리미니 운지 배우기",
      description: "숫자 1–8로 손가락 움직임을 보며 도부터 높은 도까지 익혀요.",
      images: [socialImage],
    },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#f6f1e8",
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
