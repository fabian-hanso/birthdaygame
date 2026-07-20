import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Erlaubt Zugriff auf den Dev-Server (inkl. Hot-Reload) von Handys im selben WLAN,
  // z.B. über http://192.168.0.191:3001. Ohne das blockiert Next.js Live-Updates für
  // jede Adresse außer localhost, wodurch mobile Browser auf altem Code hängen bleiben.
  allowedDevOrigins: ["192.168.0.191"],
};

export default nextConfig;
