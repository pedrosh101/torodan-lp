import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Testar no celular pela rede local (http://192.168.x.x:3000): sem isto o Next 16
  // bloqueia os scripts de desenvolvimento e a página não "hidrata" — os canvases
  // (imagens) ficam em branco. Só afeta `next dev`.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.16.*.*", "*.local"],
};

export default nextConfig;
