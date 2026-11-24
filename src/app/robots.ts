import type { MetadataRoute } from "next";

const appUrl = () => (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  const base = appUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/product/", "/customize", "/legal/"],
        disallow: ["/admin", "/api", "/account", "/checkout", "/orders", "/design", "/login", "/register", "/cart"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
