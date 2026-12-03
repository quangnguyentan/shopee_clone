"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { MapPin, Package, Star, Users } from "lucide-react";
import { toast } from "sonner";
import { useGetShopByIdQuery } from "@/src/common/api/shop.api";
import {
  useFollowShopMutation,
  useGetShopFollowerCountQuery,
  useGetShopFollowStatusQuery,
  useUnfollowShopMutation,
} from "@/src/common/api/shop-follow.api";
import { useGetMeQuery } from "@/src/common/api/user.api";
import { useGetProductsByShopQuery } from "@/src/common/api/product.api";
import { useAppSelector } from "@/src/common/hooks/useAppSelector";
import { getAssetUrl } from "@/src/lib/assets";
import ProductCard from "@/src/features/home/components/ProductCard";
import ShopChatButton from "@/src/features/shop/components/ShopChatButton";

const ShopPage = () => {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated,
  );
  const { data: shop, isLoading: isShopLoading, isError } = useGetShopByIdQuery(id);
  const { data: products = [], isLoading: areProductsLoading } =
    useGetProductsByShopQuery(id);
  const { data: followerData } = useGetShopFollowerCountQuery(id);
  const { data: followStatus } = useGetShopFollowStatusQuery(id, {
    skip: !isAuthenticated,
  });
  const { data: profile } = useGetMeQuery(undefined, {
    skip: !isAuthenticated,
  });
  const canInteract = isAuthenticated && profile?.role === "buyer";
  const [followShop, { isLoading: isFollowing }] = useFollowShopMutation();
  const [unfollowShop, { isLoading: isUnfollowing }] =
    useUnfollowShopMutation();

  const followerCount =
    followStatus?.follower_count ??
    followerData?.follower_count ??
    shop?.follower_count ??
    0;
  const logoUrl = getAssetUrl(shop?.logo);

  const handleFollow = async () => {
    if (!isAuthenticated) {
      router.push(
        `/buyer/login?redirect=${encodeURIComponent(`/shop/${id}`)}`,
      );
      return;
    }
    if (!canInteract) {
      toast.error("Chỉ tài khoản người mua mới có thể theo dõi cửa hàng.");
      return;
    }
    try {
      if (followStatus?.is_following) {
        await unfollowShop(id).unwrap();
        toast.success("Đã bỏ theo dõi cửa hàng.");
      } else {
        await followShop(id).unwrap();
        toast.success("Đã theo dõi cửa hàng.");
      }
    } catch {
      toast.error("Không thể cập nhật theo dõi. Vui lòng thử lại.");
    }
  };

  if (isShopLoading) {
    return (
      <main className="mx-auto max-w-screen-xl px-4 py-8 sm:px-8">
        <div className="h-52 animate-pulse bg-white" />
      </main>
    );
  }

  if (isError || !shop) {
    return (
      <main className="mx-auto max-w-screen-xl px-4 py-16 text-center sm:px-8">
        <p role="alert" className="text-gray-600">
          Không tìm thấy cửa hàng này.
        </p>
        <Link href="/" className="mt-4 inline-block text-red-primary">
          Về trang chủ
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-screen-xl space-y-5 px-4 py-6 sm:px-8">
      <section className="rounded-sm bg-white p-5 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-full border border-gray-100 bg-gray-50 sm:size-28">
              {logoUrl ? (
                <Image
                  src={logoUrl}
                  alt={shop.name}
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="112px"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-3xl font-semibold text-red-primary">
                  {shop.name.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-xl font-medium text-gray-800 sm:text-2xl">
                {shop.name}
              </h1>
              <p className="mt-1 flex items-center gap-2 text-sm text-gray-500">
                {shop.is_mall && (
                  <span className="bg-red-primary px-1.5 py-0.5 text-[10px] font-medium text-white">
                    SHOPEE MALL
                  </span>
                )}
                Cửa hàng Shopee
              </p>
              {shop.province_name && (
                <p className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                  <MapPin aria-hidden="true" className="size-4" />
                  {shop.province_name}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3 sm:justify-end">
            <ShopChatButton
              shopId={id}
              shopName={shop.name}
              className="px-5 py-2.5"
            />
            <button
              type="button"
              onClick={handleFollow}
              disabled={isFollowing || isUnfollowing}
              className="inline-flex items-center gap-2 rounded-sm bg-red-primary px-5 py-2.5 text-sm text-white hover:bg-red-600 disabled:opacity-60"
            >
              <Users aria-hidden="true" className="size-4" />
              {followStatus?.is_following ? "Đang theo dõi" : "Theo dõi"}
            </button>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-4 border-t border-gray-100 pt-5 sm:grid-cols-4">
          <div className="flex items-center gap-2 text-sm">
            <Package aria-hidden="true" className="size-4 text-red-primary" />
            <span className="text-gray-500">Sản phẩm</span>
            <strong className="text-gray-800">{products.length}</strong>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Users aria-hidden="true" className="size-4 text-red-primary" />
            <span className="text-gray-500">Người theo dõi</span>
            <strong className="text-gray-800">{followerCount}</strong>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Star aria-hidden="true" className="size-4 text-amber-500" />
            <span className="text-gray-500">Đánh giá</span>
            <strong className="text-gray-800">
              {Number(shop.rating ?? 0).toFixed(1)}
            </strong>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-gray-500">Đánh giá shop</span>
            <strong className="text-gray-800">{shop.rating_count ?? 0}</strong>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="bg-white px-5 py-4 text-lg font-medium uppercase text-gray-800">
          Tất cả sản phẩm
        </h2>
        {areProductsLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, index) => (
              <div key={index} className="aspect-[3/4] animate-pulse bg-white" />
            ))}
          </div>
        ) : products.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="bg-white px-5 py-14 text-center text-sm text-gray-500">
            Cửa hàng chưa có sản phẩm đang bán.
          </div>
        )}
      </section>

    </main>
  );
};

export default ShopPage;
