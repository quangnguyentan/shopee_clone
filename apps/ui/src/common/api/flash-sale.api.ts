import { baseApi } from "../config/baseApi";

export interface FlashSaleSchedule {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  banner_image?: string | null;
}

export interface FlashSaleItem {
  id: number;
  flash_price: number;
  discount_percent: number;
  stock: number;
  sold: number;
  product_variant: {
    id: string;
    product: {
      id: string;
      name: string;
      images?: Array<{
        url?: string;
        original?: string;
        is_primary?: boolean;
      }>;
    };
  };
}

export interface ActiveFlashSale extends FlashSaleSchedule {
  server_time: string;
  countdown: number;
}

export const flashSaleApi = baseApi.injectEndpoints({
  overrideExisting: false,
  endpoints: (builder) => ({
    getActiveFlashSale: builder.query<ActiveFlashSale | null, void>({
      query: () => ({
        url: "/flash-sales/active/current",
        method: "GET",
      }),
    }),

    getFlashSaleSchedule: builder.query<FlashSaleSchedule[], void>({
      query: () => ({
        url: "/flash-sales/schedule",
        method: "GET",
      }),
    }),

    getFlashSaleItems: builder.query<FlashSaleItem[], number>({
      query: (flashSaleId) => ({
        url: `/flash-sale-items/flash-sale/${flashSaleId}`,
        method: "GET",
      }),
    }),
  }),
});

export const {
  useGetActiveFlashSaleQuery,
  useGetFlashSaleScheduleQuery,
  useGetFlashSaleItemsQuery,
} = flashSaleApi;
