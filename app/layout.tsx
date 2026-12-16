import { getRootAppUrl } from "@/utils/constants/api";
import StyledComponentsRegistry from "@/lib/registry";
import { SerwistProvider } from "@/lib/serwist-provider";
import { Metadata, Viewport } from "next";

const logoIconUrl = `${getRootAppUrl()}/mepod-logo.png`;

export const metadata: Metadata = {
  title: "mePod",
  description: "A retro click-wheel music player built for the web.",
  metadataBase: new URL(getRootAppUrl()),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "mePod",
  },
  openGraph: {
    url: getRootAppUrl(),
    title: "mePod",
    description: "A retro click-wheel music player built for the web.",
    type: "website",
    images: [
      {
        url: logoIconUrl,
        width: 500,
        height: 500,
        alt: "mePod",
      },
    ],
  },
  icons: [
    {
      rel: "icon",
      type: "image/png",
      sizes: "192x192",
      url: `${getRootAppUrl()}/android-chrome-192x192.png?v=1.1.0`,
    },
    {
      rel: "icon",
      type: "image/png",
      sizes: "32x32",
      url: `${getRootAppUrl()}/favicon-32x32.png?v=1.1.0`,
    },
    {
      rel: "apple-touch-icon",
      sizes: "180x180",
      url: `${getRootAppUrl()}/apple-touch-icon.png?v=1.1.0`,
    },
    {
      rel: "shortcut icon",
      url: `${getRootAppUrl()}/favicon.ico?v=1.1.0`,
    },
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html>
      <body>
        <SerwistProvider swUrl="/sw.js" options={{ scope: "/" }}>
          <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
        </SerwistProvider>
      </body>
    </html>
  );
}
