"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  useGetActiveFlashSaleQuery,
  useGetFlashSaleItemsQuery,
  useGetFlashSaleScheduleQuery,
} from "@/src/common/api/flash-sale.api";
import { getAssetUrl } from "@/src/lib/assets";

const formatTime = (value: string) =>
  new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const FlashSalePage = () => {
  const { data: schedule = [], isLoading, isError } = useGetFlashSaleScheduleQuery();
  const { data: activeSale } = useGetActiveFlashSaleQuery();
  const [manualSelectedId, setManualSelectedId] = useState<number | null>(null);
  const selectedId = schedule.some((sale) => sale.id === manualSelectedId)
    ? manualSelectedId
    : schedule.find((sale) => sale.id === activeSale?.id)?.id ??
      schedule[0]?.id ??
      null;

  const {
    data: items = [],
    isLoading: areItemsLoading,
    isError: areItemsError,
  } = useGetFlashSaleItemsQuery(selectedId ?? 0, {
    skip: selectedId === null,
  });

  return (
    <main className="mx-auto max-w-screen-xl space-y-5 px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 bg-white px-5 py-5">
        <div>
          <p className="text-sm font-semibold tracking-widest text-red-primary">
            SHOPEE FLASH SALE
          </p>
          <h1 className="mt-1 text-xl font-medium text-gray-800">
            Săn deal giá sốc
          </h1>
        </div>
        <Link href="/" className="text-sm text-red-primary hover:underline">
          Tiếp tục mua sắm
        </Link>
      </header>

      <section aria-label="Khung giờ Flash Sale" className="bg-white">
        {isLoading ? (
          <div className="h-20 animate-pulse bg-gray-100" />
        ) : isError ? (
          <p role="alert" className="p-5 text-sm text-red-primary">
            Không thể tải lịch Flash Sale.
          </p>
        ) : schedule.length ? (
          <div className="flex overflow-x-auto border-b border-gray-100">
            {schedule.map((sale) => {
              const isSelected = sale.id === selectedId;
              const isActive = sale.id === activeSale?.id;
              return (
                <button
                  key={sale.id}
                  type="button"
                  onClick={() => setManualSelectedId(sale.id)}
                  aria-pressed={isSelected}
                  className={`min-w-36 flex-1 border-b-2 px-4 py-4 text-center ${
                    isSelected
                      ? "border-red-primary text-red-primary"
                      : "border-transparent text-gray-600 hover:text-red-primary"
                  }`}
                >
                  <span className="block text-lg font-semibold">
                    {formatTime(sale.start_time)}
                  </span>
                  <span className="mt-1 block text-xs">
                    {isActive ? "ĐANG DIỄN RA" : sale.name}
                  </span>
                  <span className="mt-1 block text-[11px] text-gray-400">
                    đến {formatTime(sale.end_time)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="p-6 text-center text-sm text-gray-500">
            Hôm nay chưa có khung giờ Flash Sale nào được mở.
          </p>
        )}
      </section>

      {selectedId !== null && (
        <section>
          {areItemsError ? (
            <p role="alert" className="bg-white p-8 text-center text-sm text-red-primary">
              Không thể tải sản phẩm Flash Sale.
            </p>
          ) : areItemsLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className="aspect-[3/4] animate-pulse bg-white" />
              ))}
            </div>
          ) : items.length ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {items.map((item) => {
                const product = item.product_variant.product;
                const image =
                  product.images?.find((entry) => entry.is_primary) ??
                  product.images?.[0];
                const imageUrl = getAssetUrl(image?.original ?? image?.url);
                return (
                  <Link
                    key={item.id}
                    href={`/product/${product.id}`}
                    className="group bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="relative aspect-square overflow-hidden bg-gray-50">
                      {imageUrl ? (
                        <Image
                          src={imageUrl}
                          alt={product.name}
                          fill
                          unoptimized
                          sizes="(max-width: 640px) 50vw, 20vw"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center text-xs text-gray-400">
                          Chưa có hình ảnh
                        </span>
                      )}
                      <span className="absolute right-0 top-0 bg-yellow-300 px-2 py-1 text-xs font-medium text-red-primary">
                        -{item.discount_percent}%
                      </span>
                    </div>
                    <h2 className="mt-3 line-clamp-2 min-h-10 text-sm text-gray-800">
                      {product.name}
                    </h2>
                    <p className="mt-2 text-lg font-medium text-red-primary">
                      ₫{item.flash_price.toLocaleString("vi-VN")}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Đã bán {item.sold} · Còn {item.stock}
                    </p>
                  </Link>
                );
              })}
            </div>
          ) : (
            <p className="bg-white p-8 text-center text-sm text-gray-500">
              Khung giờ này chưa có sản phẩm.
            </p>
          )}
        </section>
      )}
    </main>
  );
};

export default FlashSalePage;
