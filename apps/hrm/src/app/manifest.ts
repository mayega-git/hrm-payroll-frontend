import type { MetadataRoute } from "next";

/**
 * Web app manifest for the HRM app — makes it installable and launchable offline.
 * Payroll ships its own manifest with its own identity; only HRM uses the hrm-logo mark.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "KSM HRM",
    short_name: "KSM HRM",
    description: "Plateforme RH multi-tenant — KSM HRM",
    id: "/?app=hrm",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#faf7f2",
    theme_color: "#ED5B20",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
