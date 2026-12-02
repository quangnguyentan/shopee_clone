import { baseApi } from "../config/baseApi";
import type { Product } from "../types/product.type";
import type { ProductVariant } from "../types/product-variant.type";

export interface AddCartItemRequest {
  variant_id: number;
  quantity: number;
  optimisticItem?: {
    product: Product;
    variant: ProductVariant;
  };
}

export interface UpdateCartItemRequest {
  id: string | number;
  quantity: number;
  rollbackQuantity: number;
}

export interface AddCartItemResponse {
  id: string | number;
  quantity: number;
  cartId: string | number;
}

export interface CartItemView {
  id: string | number;
  quantity: number;
  product_variant: ProductVariant & { product: Product };
}

export interface CartView {
  id: string | number;
  items: CartItemView[];
}

export const cartApi = baseApi
  .enhanceEndpoints({ addTagTypes: ["Cart"] })
  .injectEndpoints({
    overrideExisting: true,
    endpoints: (builder) => ({
      getMyCart: builder.query<CartView | null, void>({
        query: () => ({ url: "/carts", method: "GET" }),
        providesTags: [{ type: "Cart", id: "ME" }],
      }),
      addCartItem: builder.mutation<AddCartItemResponse, AddCartItemRequest>({
        query: ({ variant_id, quantity }) => ({
          url: "/carts/items",
          method: "POST",
          data: { variant_id, quantity },
        }),
        async onQueryStarted(
          { variant_id, quantity, optimisticItem },
          { dispatch, getState, queryFulfilled },
        ) {
          const optimisticId = `pending-${variant_id}`;
          const cartBeforeRequest =
            cartApi.endpoints.getMyCart.select()(getState()).data;
          const optimisticCart =
            !cartBeforeRequest && optimisticItem
              ? dispatch(
                  cartApi.util.upsertQueryData("getMyCart", undefined, {
                    id: 0,
                    items: [
                      {
                        id: optimisticId,
                        quantity,
                        product_variant: {
                          ...optimisticItem.variant,
                          product: optimisticItem.product,
                        },
                      },
                    ],
                  }),
                )
              : undefined;
          const optimisticUpdate = dispatch(
            cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
              if (!draft) return;
              const existing = draft.items.find(
                (item) =>
                  String(item.product_variant.id) === String(variant_id),
              );
              if (existing) {
                existing.quantity += quantity;
              } else if (optimisticItem) {
                draft.items.push({
                  id: optimisticId,
                  quantity,
                  product_variant: {
                    ...optimisticItem.variant,
                    product: optimisticItem.product,
                  },
                });
              }
            }),
          );
          try {
            const { data } = await queryFulfilled;
            if (optimisticCart) await optimisticCart;
            const cachedCart =
              cartApi.endpoints.getMyCart.select()(getState()).data;
            if (!cachedCart && optimisticItem) {
              dispatch(
                cartApi.util.upsertQueryData("getMyCart", undefined, {
                  id: data.cartId,
                  items: [
                    {
                      id: data.id,
                      quantity: data.quantity,
                      product_variant: {
                        ...optimisticItem.variant,
                        product: optimisticItem.product,
                      },
                    },
                  ],
                }),
              );
              return;
            }
            dispatch(
              cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
                if (!draft) return;
                const item = draft.items.find(
                  (entry) =>
                    String(entry.product_variant.id) === String(variant_id),
                );
                if (item) {
                  item.id = data.id;
                  item.quantity = data.quantity;
                }
              }),
            );
          } catch {
            if (optimisticCart) await optimisticCart;
            optimisticUpdate.undo();
            dispatch(
              cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
                if (draft) {
                  draft.items = draft.items.filter(
                    (item) => String(item.id) !== optimisticId,
                  );
                }
              }),
            );
          }
        },
        invalidatesTags: [{ type: "Cart", id: "ME" }],
      }),
      removeCartItem: builder.mutation<{ success: boolean }, string>({
        query: (id) => ({
          url: `/carts/items/${id}`,
          method: "DELETE",
        }),
        async onQueryStarted(id, { dispatch, queryFulfilled }) {
          const optimisticUpdate = dispatch(
            cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
              if (draft) {
                draft.items = draft.items.filter(
                  (item) => String(item.id) !== String(id),
                );
              }
            }),
          );
          try {
            await queryFulfilled;
          } catch {
            optimisticUpdate.undo();
          }
        },
        invalidatesTags: [{ type: "Cart", id: "ME" }],
      }),
      updateCartItem: builder.mutation<unknown, UpdateCartItemRequest>({
        query: ({ id, quantity }) => ({
          url: `/carts/items/${id}`,
          method: "PATCH",
          data: { quantity },
        }),
        async onQueryStarted(
          { id, quantity, rollbackQuantity },
          { dispatch, queryFulfilled },
        ) {
          dispatch(
            cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
              const item = draft?.items.find(
                (entry) => String(entry.id) === String(id),
              );
              if (item) item.quantity = quantity;
            }),
          );
          try {
            await queryFulfilled;
          } catch {
            dispatch(
              cartApi.util.updateQueryData("getMyCart", undefined, (draft) => {
                const item = draft?.items.find(
                  (entry) => String(entry.id) === String(id),
                );
                if (item?.quantity === quantity) {
                  item.quantity = rollbackQuantity;
                }
              }),
            );
          }
        },
        invalidatesTags: (_result, error) =>
          error ? [{ type: "Cart", id: "ME" }] : [],
      }),
    }),
  });

export const {
  useGetMyCartQuery,
  useAddCartItemMutation,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} = cartApi;
