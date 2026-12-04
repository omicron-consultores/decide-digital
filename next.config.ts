import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  /**
   * Ningún ambiente de Decide Digital debe aparecer en buscadores: es una app
   * institucional interna (staging, y también producción de cada cliente).
   * Se aplica aquí, y no solo en netlify.toml, porque los encabezados de Netlify
   * no llegan a las páginas generadas en el servidor (spec 1.6, regla 9).
   */
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
    ];
  },
};

export default nextConfig;
