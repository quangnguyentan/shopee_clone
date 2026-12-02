export const KafkaTopics = {
  ORDER_COMPLETED: 'shopee.orders.completed',
  PRODUCT_UPDATED: 'shopee.products.updated',
  USER_SIGNALS: 'shopee.user.signals',
} as const;

export interface OrderCompletedEvent {
  orderId: string;
  userId: string;
  items: Array<{ productId: string; quantity: number }>;
}

export interface ProductUpdatedEvent {
  productId: string;
  operation: 'created' | 'updated' | 'deleted';
}

export interface UserSignalEvent {
  action: 'search' | 'click';
  userId?: string | number | null;
  productId?: string | number | null;
  keyword?: string;
}
