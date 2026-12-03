"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import FilterSidebar from "./FilterSidebar";
import ProductList from "./ProductList";

export interface CategoryFilters {
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  mallOnly: boolean;
  discountedOnly: boolean;
  inStock: boolean;
  provinceCodes: number[];
  attributeFilters: Record<string, string[]>;
}

const EMPTY_FILTERS: CategoryFilters = {
  mallOnly: false,
  discountedOnly: false,
  inStock: false,
  provinceCodes: [],
  attributeFilters: {},
};

interface CategoryCatalogProps {
  categoryId: string;
}

const CategoryCatalog = ({ categoryId }: CategoryCatalogProps) => {
  const [filters, setFilters] = useState<CategoryFilters>(EMPTY_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const applyFilters = (nextFilters: CategoryFilters) => {
    setFilters(nextFilters);
    setShowFilters(false);
    router.replace(pathname);
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[190px_minmax(0,1fr)]">
      <button
        type="button"
        aria-controls="category-filters"
        aria-expanded={showFilters}
        onClick={() => setShowFilters((current) => !current)}
        className="flex items-center justify-between rounded-sm bg-white px-4 py-3 text-sm text-gray-700 lg:hidden"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden="true">☷</span>
          Bộ lọc và danh mục
        </span>
        <span className="text-red-primary">{showFilters ? "Ẩn" : "Mở"}</span>
      </button>
      <div
        id="category-filters"
        className={`${showFilters ? "block" : "hidden"} min-w-0 lg:block`}
      >
        <FilterSidebar
          categoryId={categoryId}
          filters={filters}
          onApplyFilters={applyFilters}
        />
      </div>
      <div className="min-w-0 lg:col-start-2">
        <ProductList categoryId={categoryId} filters={filters} />
      </div>
    </div>
  );
};

export default CategoryCatalog;
