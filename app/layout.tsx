import { getRootAppUrl } from "@/api/spotify/utils";
import StyledComponentsRegistry from "@/lib/registry";
import { SerwistProvider } from "@/lib/serwist-provider";
import { Metadata, Viewport } from "next";

const logoIconUrl = `${getRootAppUrl()}/ipod/mepod-logo.png`;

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
    url: `${getRootAppUrl()}/ipod`,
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
      rel: "apple-touch-icon",
      sizes: "500x500",
      url: logoIconUrl,
    },
    {
      rel: "icon",
      type: "image/png",
      url: logoIconUrl,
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
        <SerwistProvider swUrl="/ipod/sw.js" options={{ scope: "/ipod/" }}>
          <StyledComponentsRegistry>{children}</StyledComponentsRegistry>
        </SerwistProvider>
      </body>
    </html>
  );
}
