import ProductsContent from "@/components/client-products/client-products-content";
import { getFilteredProductsClient } from "../../../actions/products-server-actions";
import { categories } from "@/lib/data";
import type { Metadata } from "next";

type ProductsPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export async function generateMetadata({
  searchParams,
}: ProductsPageProps): Promise<Metadata> {
  const resolvedParams = await searchParams;

  const rawCategory =
    typeof resolvedParams.category === "string"
      ? resolvedParams.category
      : "all";
  const query =
    typeof resolvedParams.search === "string"
      ? resolvedParams.search.trim()
      : "";

  // Match against your normalized categories in src/lib/data.ts
  const activeCategory = categories.find((cat) => cat.id === rawCategory);

  // Build clean canonical URL (exclude internal search queries from canonical)
  const canonicalPath = activeCategory
    ? `/products?category=${encodeURIComponent(activeCategory.id)}`
    : "/products";

  // Keep titles concise (~45-60 chars total with layout template) and unique
  const title = activeCategory
    ? `${activeCategory.name} مودرن بجودة عالية وأسعار تنافسية`
    : "المتجر - تربيزة تلفزيون، تسريحات، مكاتب وأثاث مودرن";

  const description = activeCategory
    ? `تصفح أحدث تشكيلة ${activeCategory.name} من روفيدا للأثاث. تصاميم عصرية وخامات عالية الجودة مع توصيل لجميع المحافظات في مصر.`
    : "اكتشف مجموعة روفيدا للأثاث: تربيزة تلفزيون، تسريحات، مكاتب وأثاث مودرن بجودة عالية وأسعار تنافسية. تصفح تشكيلتنا الواسعة الآن!";

  const hasInvalidCategory = rawCategory !== "all" && !activeCategory;

  return {
    title,
    description,
    alternates: {
      // Automatically resolves against metadataBase ("https://www.rofida-furniture.com")
      canonical: canonicalPath,
    },
    openGraph: {
      title,
      description,
      url: canonicalPath,
    },
    // Prevent Google from indexing internal search queries or unrecognized category parameters
    ...(query || hasInvalidCategory
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
  };
}

export default async function ProductsPage({
  searchParams,
}: ProductsPageProps) {
  const resolvedParams = await searchParams;

  const category =
    typeof resolvedParams.category === "string"
      ? resolvedParams.category
      : "all";
  const query =
    typeof resolvedParams.search === "string" ? resolvedParams.search : "";

  // Fetch ONLY the matching products directly on the server
  const products = await getFilteredProductsClient({
    category,
    query,
  });

  return (
    <div className="min-h-screen flex flex-col">
      <ProductsContent
        products={products}
        initialCategory={category}
        initialQuery={query}
      />
    </div>
  );
}
