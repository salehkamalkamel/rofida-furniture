import { siteConfig } from "./src/lib/site-config";
import { categories } from "./src/lib/data";

const config = {
  siteUrl: siteConfig.url,
  generateRobotsTxt: true,
  trailingSlash: false,
  sitemapSize: 5000,
  changefreq: "weekly",
  priority: 0.7,

  exclude: [
    "/auth/*",
    "/forbidden",
    "/account/*",
    "/api/*",
    "/_not-found",
    "/dashboard/*",
  ],

  additionalPaths: async (config) => {
    const categoryPaths = await Promise.all(
      categories.map((cat) =>
        config.transform(config, `/products?category=${cat.id}`, {
          changefreq: "weekly",
          priority: 0.8, // Slightly higher priority than default for main category pages
        }),
      ),
    );

    return categoryPaths;
  },

  robotsTxtOptions: {
    policies: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/account", "/api", "/dashboard"],
      },
    ],
  },
};

export default config;
