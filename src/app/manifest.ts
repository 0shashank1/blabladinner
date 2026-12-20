import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BlaBlaDinner",
    short_name: "BlaBlaDinner",
    description: "Find home-cooked dinners hosted by neighbours.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [],
  };
}
