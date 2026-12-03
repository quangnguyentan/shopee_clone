"use client";

import Image from "next/image";
import Link from "next/link";
import { useGetShopeeMallActiveQuery } from "@/src/common/api/shop.api";
import { getAssetUrl } from "@/src/lib/assets";
import { Store } from "lucide-react";
import ShopChatButton from "@/src/features/shop/components/ShopChatButton";

const MallPage = () => {
  const { data: shops = [], isLoading, isError } = useGetShopeeMallActiveQuery(100);

  return (
    <main className="mx-auto max-w-screen-xl space-y-6 px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-red-primary bg-white px-5 py-5">
        <div>
          <p className="text-sm font-medium tracking-widest text-red-primary">
            SHOPEE MALL
          </p>
          <h1 className="mt-1 text-xl font-medium text-gray-800">
            Thương hiệu chính hãng
          </h1>
        </div>
        <p className="text-sm text-gray-500">
          Chính hãng 100% · Đổi trả trong 15 ngày
        </p>
      </header>

      {isError ? (
        <p role="alert" className="bg-white p-8 text-center text-sm text-red-primary">
          Không thể tải cửa hàng Shopee Mall. Vui lòng thử lại sau.
        </p>
      ) : isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="aspect-[4/5] animate-pulse bg-white" />
          ))}
        </div>
      ) : shops.length ? (
        <section
          aria-label="Cửa hàng Shopee Mall"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {shops.map((shop) => {
            const logo = getAssetUrl(shop.logo);
            return (
              <article
                key={shop.id}
                className="flex min-w-0 flex-col bg-white p-3 shadow-sm"
              >
                <Link
                  href={`/shop/${shop.id}`}
                  className="group relative mb-3 block aspect-square overflow-hidden bg-gray-50"
                  aria-label={`Xem shop ${shop.name}`}
                >
                  {logo ? (
                    <Image
                      src={logo}
                      alt={shop.name}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 20vw"
                      className="object-contain p-3 transition group-hover:scale-105"
                    />
                  ) : (
                    <span className="flex h-full items-center justify-center text-3xl font-semibold text-red-primary">
                      {shop.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="absolute left-0 top-0 bg-red-primary px-2 py-1 text-[10px] font-medium text-white">
                    MALL
                  </span>
                </Link>
                <h2 className="line-clamp-2 min-h-10 text-sm font-medium text-gray-800">
                  {shop.name}
                </h2>
                <div className="mt-auto flex gap-2 pt-3">
                  <Link
                    href={`/shop/${shop.id}`}
                    className="flex-1 border border-red-primary py-2 text-center text-xs text-red-primary hover:bg-red-50 flex items-center justify-center gap-2"
                  >
                    <Store size={16} />
                    <span>
                      Xem shop
                    </span>
                  </Link>
                  <ShopChatButton
                    shopId={shop.id}
                    shopName={shop.name}
                    className="flex-1 border-0 bg-red-primary px-2 py-2 text-xs text-white hover:bg-red-600"
                  />
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <p className="bg-white p-10 text-center text-sm text-gray-500">
          Hiện chưa có cửa hàng Shopee Mall.
        </p>
      )}
    </main>
  );
};

export default MallPage;
