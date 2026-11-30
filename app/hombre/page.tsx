import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { ProductCatalog } from "@/components/product-catalog";
import { getProducts, getStrapiMedia } from "@/lib/strapi";

// Página de categoría Hombre: productos de Strapi con filtros reales
export default async function MenPage() {
  const { data: products } = await getProducts({ category: "hombre", pageSize: 100 });

  return (
    <main className="flex flex-col min-h-screen">
      {/* Banner de categoría */}
      <section className="relative h-[200px] md:h-[300px]">
        <Image
          src={getStrapiMedia((products[2] ?? products[0])?.image?.url)}
          alt="Moda Hombre"
          fill
          className="object-cover"
        />
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
          <div className="text-center text-white">
            <h1 className="text-3xl md:text-5xl font-bold">Moda Hombre</h1>
            <p className="mt-2 md:mt-4 text-sm md:text-base max-w-md mx-auto">
              Descubre nuestra colección de ropa para hombre, diseñada para
              combinar estilo y comodidad.
            </p>
          </div>
        </div>
      </section>

      {/* Breadcrumb */}
      <div className="container px-4 py-4 md:px-6">
        <nav className="flex text-sm text-gray-500">
          <Link href="/" className="hover:text-gray-700">
            Inicio
          </Link>
          <ChevronRight className="h-4 w-4 mx-2" />
          <span className="text-gray-900 font-medium">Hombre</span>
        </nav>
      </div>

      <div className="container px-4 py-8 md:px-6">
        <ProductCatalog products={products} />
      </div>
    </main>
  );
}
