import { getProductById } from "@/actions/_actions";
import ProductDetailContent from "@/components/client-product/product-details-content";
import ProductsSection from "@/components/products-section";
import db from "@/index";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/site-config";
import { cache } from "react";


const getProduct = cache(async (id: string) => {
  const productId = Number(id);

  if (!/^\d+$/.test(id) || !Number.isSafeInteger(productId) || productId <= 0) {
    notFound();
  }

  const product = await getProductById(productId);

  if (!product) {
    notFound();
  }

  return product;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
 const { id } = await params;
 const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  const productUrl = `${siteConfig.url}/products/${product.id}`;

  const description = `${product.name} من ${siteConfig.name}. تصميم عصري، جودة عالية، وإمكانية التعديل حسب الطلب. شحن لجميع محافظات مصر مع ضمان.`;

  return {
    title: product.name,
    description,

    alternates: {
      canonical: productUrl,
    },

    openGraph: {
      url: productUrl,
      title: `${product.name} | ${siteConfig.name}`,
      description,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
      type: "website",

      images: (product.images ?? []).map((image) => ({
        url: image,
        alt: product.name,
      })),
    },
  };
}

export async function generateStaticParams() {
  const products = await db.query.products.findMany();
  return products.map((product) => ({ id: String(product.id) }));
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
const { id } = await params;
const product = await getProduct(id);

  if (!product) {
    notFound();
  }
const productUrl = `${siteConfig.url}/products/${product.id}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    url: productUrl,

    name: product.name,
    image: product.images,
    description: product.detailedDescription,

    brand: {
      "@type": "Brand",
      name: siteConfig.name,
    },

    offers: {
      "@type": "Offer",
      price: product.price,
      priceCurrency: siteConfig.currency,

      availability:
        product.stockStatus !== "out_of_stock"
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",

      url: `${siteConfig.url}/products/${product.id}`,
    },
  };

  return (
    <main className="min-h-screen bg-background text-foreground" dir="rtl">
      {/* Structured Data for Google */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetailContent product={product} similarProducts={[product]} />
      <ProductsSection
        category={product.category}
        title="منتجات مشابهة"
        subtitle="المزيد من المنتجات المشابهة"
      />
    </main>
  );
}
