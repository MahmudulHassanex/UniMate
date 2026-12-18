import { createFileRoute } from "@tanstack/react-router";

const ICON = "https://media.base44.com/images/public/6b237241c91745ed0b5c76c7/09807eecb00d2a532cc9f207d130dd92_generated_image.png";

const MANIFEST = {
  name: "Unimate",
  short_name: "Unimate",
  description: "Your campus, in sync — personal attendance tracker for college students.",
  start_url: "/",
  scope: "/",
  display: "standalone",
  orientation: "portrait",
  background_color: "#f7f8f4",
  theme_color: "#2f805e",
  icons: [
    { src: ICON, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: ICON, sizes: "192x192", type: "image/png", purpose: "any" },
  ],
};

export const Route = createFileRoute("/api/public-routes/manifest")({
  server: {
    handlers: {
      GET: async () =>
        new Response(JSON.stringify(MANIFEST), {
          headers: {
            "content-type": "application/manifest+json",
            "cache-control": "public, max-age=3600",
          },
        }),
    },
  },
});