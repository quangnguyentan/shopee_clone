"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { useGetActiveFlashSaleQuery, useGetFlashSaleItemsQuery } from "@/src/common/api/flash-sale.api";
import { useGetMyOrdersQuery } from "@/src/common/api/order.api";
import { useAppSelector } from "@/src/common/hooks/useAppSelector";

const statusLabels: Record<string, string> = {
  pending_payment: "Chờ thanh toán",
  paid: "Đã thanh toán",
  processing: "Đang xử lý",
  shipped: "Đang giao",
  completed: "Đã hoàn thành",
  cancelled: "Đã hủy",
  refund_pending: "Đang chờ hoàn tiền",
  refunded: "Đã hoàn tiền",
};

const NotificationList = () => {
  const previousStatuses = useRef(new Map<string, string>());
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated,
  );
  const {
    data: orders,
    isLoading: areOrdersLoading,
    isError: areOrdersError,
  } = useGetMyOrdersQuery(
    { page: 1, limit: 5 },
    {
      skip: !isAuthenticated,
      pollingInterval: 30_000,
      refetchOnFocus: true,
    },
  );
  const { data: activeSale } = useGetActiveFlashSaleQuery();
  const { data: saleItems = [] } = useGetFlashSaleItemsQuery(
    activeSale?.id ?? 0,
    { skip: !activeSale },
  );

  const recentOrders = orders?.items.slice(0, 5) ?? [];
  const featuredDeal = saleItems[0];

  useEffect(() => {
    for (const order of orders?.items.slice(0, 5) ?? []) {
      const previousStatus = previousStatuses.current.get(order.id);
      if (previousStatus && previousStatus !== order.status) {
        toast.info(
          `Đơn hàng ${order.order_no}: ${
            statusLabels[order.status] ?? order.status
          }`,
        );
      }
      previousStatuses.current.set(order.id, order.status);
    }
  }, [orders?.items]);

  return (
    <div>
      {areOrdersLoading && isAuthenticated && (
        <p className="px-4 py-6 text-center text-sm text-gray-500">
          Đang tải cập nhật...
        </p>
      )}
      {areOrdersError && isAuthenticated && (
        <p role="alert" className="px-4 py-4 text-sm text-red-primary">
          Không thể tải cập nhật đơn hàng.
        </p>
      )}
      {recentOrders.map((order) => (
        <Link
          key={order.id}
          href="/user/purchase"
          className="flex gap-3 bg-[#fff3f0] px-3 py-2.5 transition-colors hover:bg-[#ffe9e3]"
        >
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center bg-[#ee4d2d] text-white"
          >
            <span className="text-xs font-semibold">ĐƠN</span>
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium leading-5 text-gray-800">
              Cập nhật đơn hàng {order.order_no}
            </span>
            <span className="mt-0.5 block text-xs leading-4 text-gray-500">
              Trạng thái hiện tại:{" "}
              {statusLabels[order.status] ?? order.status}
            </span>
          </span>
        </Link>
      ))}
      {activeSale && featuredDeal && (
        <Link
          href={`/flash-sale`}
          className="flex gap-3 bg-white px-3 py-2.5 transition-colors hover:bg-gray-50"
        >
          <span className="flex size-10 shrink-0 items-center justify-center bg-red-primary text-xs font-semibold text-white">
            SALE
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-medium leading-5 text-gray-800">
              Flash Sale đang diễn ra: {activeSale.name}
            </span>
            <span className="mt-0.5 block truncate text-xs leading-4 text-gray-500">
              {featuredDeal.product_variant.product.name} · giảm{" "}
              {featuredDeal.discount_percent}%
            </span>
          </span>
        </Link>
      )}
      {!areOrdersLoading &&
        !areOrdersError &&
        recentOrders.length === 0 &&
        !(activeSale && featuredDeal) && (
          <p className="px-4 py-8 text-center text-sm text-gray-500">
            Chưa có cập nhật mới.
          </p>
        )}
    </div>
  );
};

export default NotificationList;
