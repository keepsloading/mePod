import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "mePod",
    short_name: "mePod",
    description: "A retro click-wheel music player built for the web.",
    start_url: "/ipod",
    display: "fullscreen",
    orientation: "portrait",
    theme_color: "#000000",
    background_color: "#000000",
    icons: [
      {
        src: "/ipod/mepod-logo.png",
        sizes: "500x500",
        type: "image/png",
      },
      {
        src: "/ipod/mepod-logo.png",
        sizes: "500x500",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
