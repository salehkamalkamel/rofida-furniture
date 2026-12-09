import type { MetadataRoute } from "next";
import { and, desc, eq } from "drizzle-orm";
import db from "@/index";
import { products } from "@/db/schema";
import { categories } from "@/lib/data";
import { siteConfig } from "@/lib/site-config";

// Refresh sitemap every hour so newly added/edited products appear without redeploying
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteConfig.url,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${siteConfig.url}/products`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteConfig.url}/return-policy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${siteConfig.url}/products?category=${encodeURIComponent(cat.id)}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const activeProducts = await db
    .select({
      id: products.id,
      updatedAt: products.updatedAt,
    })
    .from(products)
    .where(
      and(
        eq(products.availableStatus, "active"),
        eq(products.isDeleted, false),
      ),
    )
    .orderBy(desc(products.updatedAt));

  const productRoutes: MetadataRoute.Sitemap = activeProducts.map(
    (product) => ({
      url: `${siteConfig.url}/products/${product.id}`,
      lastModified: product.updatedAt,
      changeFrequency: "weekly",
      priority: 0.7,
    }),
  );

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
