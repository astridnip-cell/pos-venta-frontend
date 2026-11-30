"use client";

import { useMemo, useState } from "react";
import { ChevronRight, Filter, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ProductCard } from "@/components/product-card";
import { toList } from "@/lib/strapi";

/**
 * Catálogo de una categoría con filtros reales (color, talla, precio y descuento),
 * orden y paginación. Todo se calcula con los datos que vienen de Strapi:
 * solo aparecen las opciones que de verdad tienen productos.
 */

type Sort = "relevancia" | "precio-asc" | "precio-desc" | "nuevos" | "descuento";

const PAGE_SIZE = 12;
const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL"];

const PRICE_RANGES = [
  { id: "p1", label: "Menos de $50.000", min: 0, max: 50000 },
  { id: "p2", label: "$50.000 - $100.000", min: 50000, max: 100000 },
  { id: "p3", label: "$100.000 - $200.000", min: 100000, max: 200000 },
  { id: "p4", label: "Más de $200.000", min: 200000, max: Infinity },
];

const DISCOUNTS = [10, 20, 30, 50];

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- los datos de Strapi no tienen tipos generados
type Product = any;

const price = (p: Product) => Number(p.price) || 0;
const discountPercent = (p: Product) => {
  const original = Number(p.originalPrice) || 0;
  return original > price(p) ? Math.round((1 - price(p) / original) * 100) : 0;
};
const norm = (v: string) => v.trim().toLowerCase();
const capitalize = (v: string) => v.charAt(0).toUpperCase() + v.slice(1);

function sizeRank(size: string) {
  const i = SIZE_ORDER.indexOf(size.toUpperCase());
  if (i >= 0) return i;
  const n = Number(size);
  return Number.isFinite(n) ? 100 + n : 1000;
}

export function ProductCatalog({
  products,
  title = "Productos",
  defaultSort = "relevancia",
  showDiscountFilter = false,
}: {
  products: Product[];
  title?: string;
  defaultSort?: Sort;
  showDiscountFilter?: boolean;
}) {
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);
  const [prices, setPrices] = useState<string[]>([]);
  const [minDiscount, setMinDiscount] = useState<number | null>(null);
  const [sort, setSort] = useState<Sort>(defaultSort);
  const [page, setPage] = useState(1);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // Opciones disponibles según los productos reales, con cuántos hay de cada una
  const options = useMemo(() => {
    const colorMap = new Map<string, { label: string; count: number }>();
    const sizeMap = new Map<string, number>();
    for (const p of products) {
      for (const c of new Set(toList(p.colors).map(norm))) {
        if (!c) continue;
        const entry = colorMap.get(c) ?? { label: capitalize(c), count: 0 };
        entry.count++;
        colorMap.set(c, entry);
      }
      for (const s of new Set(toList(p.sizes).map((s) => s.trim().toUpperCase()))) {
        if (s) sizeMap.set(s, (sizeMap.get(s) ?? 0) + 1);
      }
    }
    return {
      colors: [...colorMap.entries()]
        .map(([value, e]) => ({ value, ...e }))
        .sort((a, b) => a.label.localeCompare(b.label, "es")),
      sizes: [...sizeMap.entries()]
        .map(([value, count]) => ({ value, label: value, count }))
        .sort((a, b) => sizeRank(a.value) - sizeRank(b.value)),
      prices: PRICE_RANGES.map((r) => ({
        value: r.id,
        label: r.label,
        count: products.filter((p) => price(p) >= r.min && price(p) < r.max).length,
      })).filter((r) => r.count > 0),
      discounts: DISCOUNTS.map((d) => ({
        value: d,
        label: `${d}% o más`,
        count: products.filter((p) => discountPercent(p) >= d).length,
      })).filter((d) => d.count > 0),
    };
  }, [products]);

  const filtered = useMemo(() => {
    const list = products.filter((p) => {
      if (colors.length && !toList(p.colors).some((c) => colors.includes(norm(c)))) return false;
      if (sizes.length && !toList(p.sizes).some((s) => sizes.includes(s.trim().toUpperCase())))
        return false;
      if (prices.length) {
        const inRange = PRICE_RANGES.some(
          (r) => prices.includes(r.id) && price(p) >= r.min && price(p) < r.max
        );
        if (!inRange) return false;
      }
      if (minDiscount !== null && discountPercent(p) < minDiscount) return false;
      return true;
    });

    const sorted = [...list];
    if (sort === "precio-asc") sorted.sort((a, b) => price(a) - price(b));
    if (sort === "precio-desc") sorted.sort((a, b) => price(b) - price(a));
    if (sort === "nuevos")
      sorted.sort((a, b) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? "")));
    if (sort === "descuento") sorted.sort((a, b) => discountPercent(b) - discountPercent(a));
    return sorted;
  }, [products, colors, sizes, prices, minDiscount, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const visible = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const activeCount = colors.length + sizes.length + prices.length + (minDiscount !== null ? 1 : 0);

  // Cada cambio de filtro vuelve a la primera página
  const toggle = (list: string[], set: (v: string[]) => void, value: string) => {
    set(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
    setPage(1);
  };
  const clearAll = () => {
    setColors([]);
    setSizes([]);
    setPrices([]);
    setMinDiscount(null);
    setPage(1);
  };

  const goToPage = (n: number) => {
    setPage(n);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const checkboxGroup = (
    name: string,
    items: { value: string; label: string; count: number }[],
    selected: string[],
    set: (v: string[]) => void
  ) => (
    <div className="space-y-2 pt-1">
      {items.map((item) => {
        const id = `${name}-${item.value}`;
        return (
          <div key={item.value} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={selected.includes(item.value)}
              onCheckedChange={() => toggle(selected, set, item.value)}
            />
            <label htmlFor={id} className="flex-1 text-sm leading-none cursor-pointer">
              {item.label}
            </label>
            <span className="text-xs text-gray-400">({item.count})</span>
          </div>
        );
      })}
    </div>
  );

  const filtersPanel = (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-lg font-medium">Filtros</h2>
        {activeCount > 0 && (
          <button onClick={clearAll} className="text-sm text-gray-500 underline hover:text-black">
            Limpiar ({activeCount})
          </button>
        )}
      </div>

      <Accordion type="multiple" defaultValue={["color", "talla", "precio", "descuento"]}>
        {options.colors.length > 0 && (
          <AccordionItem value="color">
            <AccordionTrigger className="text-base font-medium py-3">Color</AccordionTrigger>
            <AccordionContent>{checkboxGroup("color", options.colors, colors, setColors)}</AccordionContent>
          </AccordionItem>
        )}
        {options.sizes.length > 0 && (
          <AccordionItem value="talla">
            <AccordionTrigger className="text-base font-medium py-3">Talla</AccordionTrigger>
            <AccordionContent>{checkboxGroup("talla", options.sizes, sizes, setSizes)}</AccordionContent>
          </AccordionItem>
        )}
        {options.prices.length > 0 && (
          <AccordionItem value="precio">
            <AccordionTrigger className="text-base font-medium py-3">Precio</AccordionTrigger>
            <AccordionContent>{checkboxGroup("precio", options.prices, prices, setPrices)}</AccordionContent>
          </AccordionItem>
        )}
        {showDiscountFilter && options.discounts.length > 0 && (
          <AccordionItem value="descuento">
            <AccordionTrigger className="text-base font-medium py-3">Descuento</AccordionTrigger>
            <AccordionContent>
              <div className="space-y-2 pt-1">
                {options.discounts.map((d) => {
                  const id = `descuento-${d.value}`;
                  return (
                    <div key={d.value} className="flex items-center gap-2">
                      <Checkbox
                        id={id}
                        checked={minDiscount === d.value}
                        onCheckedChange={() => {
                          setMinDiscount(minDiscount === d.value ? null : d.value);
                          setPage(1);
                        }}
                      />
                      <label htmlFor={id} className="flex-1 text-sm leading-none cursor-pointer">
                        {d.label}
                      </label>
                      <span className="text-xs text-gray-400">({d.count})</span>
                    </div>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    </div>
  );

  return (
    <div className="flex flex-col md:flex-row gap-8">
      {/* Filtros - escritorio */}
      <aside className="hidden md:block w-64 flex-shrink-0">
        <div className="sticky top-20">{filtersPanel}</div>
      </aside>

      <div className="flex-1 min-w-0">
        {/* Encabezado: total, filtros móvil y orden */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div className="flex items-baseline">
            <h2 className="text-xl font-bold">{title}</h2>
            <span className="ml-2 text-sm text-gray-500">
              ({filtered.length} {filtered.length === 1 ? "artículo" : "artículos"})
            </span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="md:hidden flex items-center gap-2"
              onClick={() => setShowMobileFilters((v) => !v)}
              aria-expanded={showMobileFilters}
            >
              {showMobileFilters ? <X className="h-4 w-4" /> : <Filter className="h-4 w-4" />}
              Filtros{activeCount > 0 ? ` (${activeCount})` : ""}
            </Button>

            <Select
              value={sort}
              onValueChange={(v) => {
                setSort(v as Sort);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-[200px]" aria-label="Ordenar por">
                <SelectValue placeholder="Ordenar por" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="relevancia">Relevancia</SelectItem>
                {showDiscountFilter && <SelectItem value="descuento">Mayor descuento</SelectItem>}
                <SelectItem value="precio-asc">Precio: menor a mayor</SelectItem>
                <SelectItem value="precio-desc">Precio: mayor a menor</SelectItem>
                <SelectItem value="nuevos">Más nuevos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Filtros - celular */}
        {showMobileFilters && <div className="md:hidden mb-6 rounded-lg border p-4">{filtersPanel}</div>}

        {/* Productos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {visible.map((product) => (
            <ProductCard key={product.documentId ?? product.id} product={product} />
          ))}
        </div>

        {filtered.length === 0 && (
          <div className="text-center py-16">
            <h3 className="text-xl font-medium mb-2">No se encontraron productos</h3>
            <p className="text-gray-500 mb-4">
              {products.length === 0
                ? "Vuelve pronto, estamos preparando nuevas prendas."
                : "Ningún producto cumple con todos los filtros elegidos."}
            </p>
            {activeCount > 0 && (
              <Button variant="outline" onClick={clearAll}>
                Limpiar filtros
              </Button>
            )}
          </div>
        )}

        {/* Paginación */}
        {pageCount > 1 && (
          <nav className="flex justify-center items-center gap-1 mt-12" aria-label="Páginas">
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === 1}
              onClick={() => goToPage(currentPage - 1)}
              aria-label="Página anterior"
            >
              <ChevronRight className="h-4 w-4 rotate-180" />
            </Button>
            {Array.from({ length: pageCount }, (_, i) => (
              <Button
                key={i + 1}
                variant={currentPage === i + 1 ? "default" : "outline"}
                size="sm"
                onClick={() => goToPage(i + 1)}
                aria-current={currentPage === i + 1 ? "page" : undefined}
              >
                {i + 1}
              </Button>
            ))}
            <Button
              variant="outline"
              size="icon"
              disabled={currentPage === pageCount}
              onClick={() => goToPage(currentPage + 1)}
              aria-label="Página siguiente"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </nav>
        )}
      </div>
    </div>
  );
}
