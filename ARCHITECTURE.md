# Redis + Kafka: kiến trúc và kế hoạch triển khai

## Quyết định triển khai

Đây là kế hoạch rollout theo phase, không chuyển toàn bộ hệ thống sang Redis làm nguồn dữ liệu chuẩn trong một lần:

- PostgreSQL tiếp tục là nguồn chuẩn của đơn hàng, thanh toán, tồn kho thực tế, coupon, ví và loyalty points.
- Cart hiện đang dùng `CartItem.id` dạng bigint trong request checkout (`selected_item_ids`). Vì vậy cart chưa thể chuyển sang ghi Redis rồi sync DB bất đồng bộ mà không đổi contract checkout và cơ chế phục hồi.
- Phase đang được nối vào code là **cart cache-aside**: đọc Redis trước, miss thì đọc PostgreSQL; các lệnh ghi vẫn commit PostgreSQL trước rồi invalidate cache. Redis lỗi không làm cart API ngừng hoạt động.
- Các Lua script cho cart hash và flash-sale stock được cung cấp làm nền cho phase sau; chúng chưa được dùng để giữ tồn kho checkout hiện tại.
- Không phát `order.created`/`cart.updated` như thể event đã bền vững nếu chưa có transactional outbox. Kafka emit sau transaction có thể mất event nếu process dừng giữa hai thao tác.

### Phạm vi đang có trong code

- `RedisModule`/`RedisService` đã được đăng ký global; Redis failure ở các thao tác cache được log và fallback về PostgreSQL.
- Cart GET dùng cache-aside TTL 3 giây; add/update/remove vẫn ghi PostgreSQL rồi invalidate snapshot.
- Lua primitives cho counter/cart/flash-sale stock đã có, nhưng cart mutation và flash-sale stock chưa được chuyển sang các primitives này.
- `ProductService.viewProduct` hiện vẫn tăng `view_count` trực tiếp trong PostgreSQL. Chưa bật Kafka async flush cho views.
- Các bảng outbox/idempotency trong tài liệu là migration đề xuất, chưa được tạo; WebSocket projection/retry-DLQ cũng là các phase tiếp theo.

## Phân loại dữ liệu

| Dữ liệu                           | Chiến lược                                                                              | Nguồn chuẩn / ghi                                                              | Lý do và lưu ý                                                                                                               |
| --------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Cart: thêm/sửa/xóa                | Mục tiêu Redis-first; rollout hiện tại PostgreSQL write + Redis cache-aside             | PostgreSQL trong phase hiện tại; Redis Hash sau khi checkout hỗ trợ ID ổn định | UI có thể optimistic. Không nhận checkout từ cart chưa được sync. Cache hiện tại TTL 3 giây và bị invalidate sau write.      |
| Cart: xem                         | Cache-aside                                                                             | PostgreSQL miss/fallback                                                       | Có thể trả snapshot cũ tối đa TTL khi invalidate lỗi; chấp nhận cho giai đoạn này.                                           |
| Flash-sale stock / inventory hold | Redis atomic reservation + durable DB reservation/outbox; PostgreSQL xác nhận cuối cùng | PostgreSQL cho stock thực tế và order                                          | Không thay thế transaction/row lock của checkout. Mọi hold cần expiry/release và reconciliation.                             |
| Product view count                | Redis counter + flush theo batch/event                                                  | PostgreSQL aggregate lâu dài                                                   | Chấp nhận eventual consistency; event flush phải idempotent. Redis counter không có persistence không phải bản lưu duy nhất. |
| Search/click log                  | Kafka async consumer, batch insert                                                      | PostgreSQL log; Kafka là transport                                             | Topic hiện có `shopee.user.signals` được giữ nguyên. Thêm event ID/idempotency khi nâng schema.                              |
| Order status realtime             | PostgreSQL write trước; Redis/WebSocket là projection                                   | PostgreSQL                                                                     | Socket/Kafka chỉ thông báo sau commit; client luôn có thể fetch lại từ API.                                                  |
| Recommendation                    | Cache-aside                                                                             | Product/order history ở PostgreSQL, model/cache ở AI service                   | `shopee.products.updated` giữ nguyên để invalidate catalog cache.                                                            |
| Product detail / category         | Cache-aside                                                                             | PostgreSQL                                                                     | Cache public data theo ID/slug, invalidate từ product/category events; tránh cache quyền truy cập seller.                    |
| Số dư ví                          | DB-first + row lock/ledger                                                              | PostgreSQL                                                                     | Không dùng Redis làm nguồn chuẩn cho tiền. Cần ledger và idempotency key.                                                    |
| Coupon                            | DB-first, reserve/redeem trong transaction                                              | PostgreSQL                                                                     | Tránh redeem vượt giới hạn và áp dụng coupon lặp. Redis chỉ cache metadata/counter phụ.                                      |
| Loyalty points                    | DB-first + ledger                                                                       | PostgreSQL                                                                     | Điểm có giá trị quy đổi; cập nhật bằng transaction có idempotency.                                                           |

## Kiến trúc mục tiêu

```mermaid
flowchart LR
  UI[Next.js / Admin] --> API[NestJS API]
  API -->|Strong consistency| PG[(PostgreSQL)]
  API -->|Cache, atomic counters| R[(Redis)]
  API -->|Transactional outbox publisher| K[Kafka]
  PG --> O[Outbox rows]
  O --> K
  K --> C1[DB consumers: search, views, projections]
  C1 --> PG
  K --> C2[Recommendation FastAPI]
  C2 --> AI[TF-IDF catalog / recommendation cache]
  K --> WS[Realtime consumer / Socket.IO]
  WS --> UI
```

### Luồng cart hiện tại

```mermaid
sequenceDiagram
  participant UI
  participant API as NestJS CartService
  participant R as Redis
  participant DB as PostgreSQL
  UI->>API: GET cart
  API->>R: GET cart:view:{userId}
  alt cache hit
    R-->>API: cart snapshot (TTL 3s)
  else cache miss / Redis unavailable
    API->>DB: load cart + product relations
    DB-->>API: cart
    API->>R: SET snapshot EX 3 (best effort)
  end
  API-->>UI: cart response
  UI->>API: add/update/remove
  API->>DB: persist cart change
  DB-->>API: committed
  API->>R: DEL cart:view:{userId} (best effort)
  API-->>UI: mutation response
```

## Redis key schema và TTL

| Key                                        | Type           | Dữ liệu                                       | TTL                                                                       |
| ------------------------------------------ | -------------- | --------------------------------------------- | ------------------------------------------------------------------------- |
| `cart:view:{userId}`                       | String JSON    | Snapshot endpoint cart hiện tại               | 3 giây; cache-aside, không authoritative                                  |
| `cart:{userId}`                            | Hash           | `variantId -> quantity` cho phase Redis-first | Không TTL nếu cart persistent; xóa khi cart rỗng hoặc user đóng tài khoản |
| `flashsale:stock:{campaignId}:{variantId}` | String integer | Số lượng còn có thể giữ                       | Đến `campaignEnd + gracePeriod`; seed từ DB trước khi mở campaign         |
| `flashsale:holds:{campaignId}`             | Hash           | `reservationId -> JSON`                       | Expire reservation riêng; không chỉ dựa TTL key chung                     |
| `flashsale:hold-expiry:{campaignId}`       | Sorted Set     | `reservationId` theo Unix expiry              | Dùng worker release hold hết hạn                                          |
| `view_count:{productId}:{yyyyMMdd}`        | String integer | View trong ngày                               | 2–3 ngày để consumer flush/replay                                         |
| `order:status:{orderId}`                   | Hash           | `status`, `updatedAt`, `version`              | 24 giờ; projection có thể rebuild từ DB                                   |
| `product:{productId}`                      | String JSON    | Public product detail                         | 60–300 giây, invalidate khi product event tới                             |
| `category:{categoryId}`                    | String JSON    | Category/subcategory                          | 5–30 phút, invalidate khi category thay đổi                               |
| `recommendation:{userId}`                  | String JSON    | Recommendation response                       | 5–15 phút, invalidate khi signal/catalog thay đổi                         |

Không cache số dư ví, coupon đã redeem, trạng thái thanh toán hoặc tồn kho thực tế như nguồn chuẩn.

## Atomic Lua operations

`RedisService` cung cấp `incrementCounter`, `mutateCart` và `reserveFlashSaleStock` trong `apps/api/src/redis/redis.service.ts`.

- `INCR` + `EXPIRE` chạy trong một script để không tạo counter không có TTL khi nhiều request đồng thời.
- Cart Hash Lua hỗ trợ `add`, `set`, `remove` atomic theo `variantId`. Script chưa phải cart authoritative: nó không sinh `CartItem.id` PostgreSQL mà checkout hiện đang yêu cầu.
- Flash-sale reservation Lua fail-closed nếu stock key chưa được khởi tạo; trả lỗi nếu không đủ hàng. API caller phải có bước ghi reservation bền vững và release khi checkout thất bại/hết hạn trước khi dùng production.
- `RedisService.getJson/setJson/delete/incrementCounter` là cache/best-effort và log khi Redis lỗi. Hai primitive atomic cho cart/stock không swallow lỗi Redis.

### Ví dụ event envelope cho các topic mới

Các topic hiện có không bị đổi tên. Event mới nên dùng envelope có version và ID:

```json
{
  "eventId": "uuid",
  "eventType": "cart.item.updated",
  "schemaVersion": 1,
  "occurredAt": "2026-01-15T10:00:00.000Z",
  "aggregateId": "user-42",
  "payload": {
    "userId": "42",
    "variantId": "901",
    "quantity": 2
  }
}
```

Topic contracts đề xuất:

| Topic                               | Payload chính                                                         | Producer                | Consumer group                                                 |
| ----------------------------------- | --------------------------------------------------------------------- | ----------------------- | -------------------------------------------------------------- |
| `shopee.orders.completed` (hiện có) | `orderId`, `userId`, `items[{productId, quantity}]`                   | Order status transition | AI/recommendation signal processor; không trừ stock ở consumer |
| `shopee.products.updated` (hiện có) | `productId`, `operation`                                              | Admin product CRUD      | Recommendation catalog invalidation                            |
| `shopee.user.signals` (hiện có)     | `action`, `userId?`, `productId?`, `keyword?`                         | Search/click API        | `shopee-user-signals`; lưu `search_logs`                       |
| `cart.events`                       | `cart.item.added/updated/removed`, user/variant/quantity              | Cart service/outbox     | `cart-db-projection`, cache projection                         |
| `inventory.events`                  | `inventory.reserved/committed/released`, reservation/variant/quantity | Inventory transaction   | `inventory-db-sync`, realtime inventory projection             |
| `order.status.events`               | order ID, old/new status, version                                     | Transactional outbox    | `order-status-realtime`, notifications                         |
| `product.view.events`               | event ID, product ID, count delta/bucket                              | View counter flusher    | `product-view-db-sync`                                         |

Partition key is the owning aggregate (`userId`, `orderId`, or `variantId`) so events for one aggregate remain ordered. A consumer group that should broadcast invalidation to every AI instance needs a distinct group per instance or a shared external pub/sub; consumers in the same Kafka group divide partitions rather than each receiving every record.

### Existing NestJS producer/consumer shape

The API already has `KafkaEventPublisher.emit()` and a `SearchLogConsumer` listening on `shopee.user.signals`. A new consumer follows the same Nest pattern:

```ts
@Controller()
export class ProductViewConsumer {
  constructor(private readonly productService: ProductViewService) {}

  @EventPattern("product.view.events")
  async handle(@Payload() event: ProductViewEvent) {
    await this.productService.applyViewDeltaOnce(event);
  }
}
```

New business producers should write an outbox row in the same PostgreSQL transaction as the business change. A publisher worker sends unsent rows through the existing Kafka client and marks them published only after broker acknowledgement. Do not rely on a direct `emit()` after commit for payment, order, inventory, or other must-not-lose events.

## Idempotency, retries, and DLQ

Apply the following schema in a migration when adding outbox consumers; do not rely on Redis `SETNX` alone for durable financial or inventory events:

```sql
CREATE TABLE outbox_events (
  id uuid PRIMARY KEY,
  topic text NOT NULL,
  aggregate_id text NOT NULL,
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  last_error text
);
CREATE INDEX idx_outbox_unpublished
  ON outbox_events (created_at)
  WHERE published_at IS NULL;

CREATE TABLE processed_events (
  consumer_name text NOT NULL,
  event_id uuid NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (consumer_name, event_id)
);
```

Consumer transaction pattern:

1. Validate envelope/schema.
2. Begin PostgreSQL transaction.
3. Insert `(consumer_name,event_id)` with `ON CONFLICT DO NOTHING`.
4. If inserted, apply the DB effect in the same transaction; if already present, skip the effect.
5. Commit before the Kafka offset is considered complete.

Use bounded retries with exponential backoff and jitter; after the retry budget, publish to a topic-specific DLQ such as `product.view.events.dlq`, preserving original topic, partition, offset, event ID, error code, and attempt count. Alert on DLQ volume and provide a replay tool that retains idempotency. Validate the actual Nest/KafkaJS offset-commit behavior before claiming at-least-once delivery; a handler throwing is not by itself proof that the record will be retried.

## Strong consistency vs eventual consistency

- **Strong consistency:** payment authorization/capture, wallet/points, coupon redemption, real stock decrement, order creation/cancellation and durable inventory reservation. Keep them in PostgreSQL transactions with row locks/constraints. The existing checkout already pessimistically locks each `ProductVariant` and decrements stock transactionally; order completion must not decrement stock a second time.
- **Eventual consistency:** cart view cache, recommendation cache, view counts, search analytics, WebSocket status projections, and non-authoritative flash-sale display counts.
- Redis AOF with `appendfsync everysec` reduces but does not eliminate loss (roughly up to a second of writes under failure). For must-not-lose events, write a PostgreSQL outbox in the transaction. Rebuild cache/projections from PostgreSQL; do not infer payment or stock truth from a Redis key.
- The present cart cache is disposable. On Redis loss it repopulates from PostgreSQL. Moving cart writes to Redis-first requires stable cart item identifiers (or a redesigned checkout API), durable write capture, replay, reconciliation, and a tested DB recovery path first.

## Frontend and realtime

- Keep RTK Query optimistic updates for add/update/remove and rollback on rejected mutation. Existing UI work is already in place; Redis cache invalidation runs after DB commit.
- Flash-sale optimistic UI should show pending state and reconcile against the server's reservation result; it must never claim a reservation succeeded before the atomic reservation call responds.
- Add an authenticated Socket.IO gateway only for projections: `order.status.updated`, `inventory.changed`, and `cart.count.updated`. Authorize rooms by user/shop ownership. On reconnect, fetch authoritative API state because socket messages are transient.
- Do not let a WebSocket payload authorize payment, fulfillment, or inventory changes.

## Monitoring

Instrument and dashboard:

- Redis command latency, connection errors, cache hit/miss ratio, evictions, memory, AOF health, and rejected commands.
- Kafka consumer lag per group/topic/partition, produce latency/error rate, retry count, DLQ count, and oldest unpublished outbox age.
- PostgreSQL pool saturation, transaction latency, lock wait time, checkout stock conflicts, and outbox publish backlog.
- API p50/p95/p99 for cart read/mutations, checkout, and product detail; include cache-hit label.

Initial alerts: consumer lag > 60 seconds for 5 minutes; oldest outbox row > 1 minute for order/inventory events; any payment/inventory DLQ event; Redis error rate > 1% for 5 minutes; checkout p95 above the agreed SLO. Calibrate thresholds from baseline rather than treating these as final SLOs.

## Migration plan

### Phase 1 — Cart

1. Deploy current cache-aside and short TTL; measure hit ratio and latency. Keep PostgreSQL writes and checkout unchanged.
2. Run shadow comparison between Redis snapshot and PostgreSQL response. Verify invalidation on add/update/remove and stale-cache bound.
3. Only after adding durable outbox and stable cart identity, enable Redis-first behind a feature flag for a small cohort. Reconcile Redis carts against DB and disable the flag immediately if mismatch/error thresholds rise.
4. Rollback: turn off Redis reads/writes; existing DB cart remains authoritative in current phase. For a future Redis-first phase, drain/replay outbox before switching off Redis writes.

### Phase 2 — Flash sale

1. Populate Redis campaign keys from locked DB stock and verify campaign/version.
2. Enable Lua reservation for display/hold only; persist hold/outbox, set expiry, and run a release/reconciliation worker.
3. Compare successful reservations to DB stock and test duplicate requests/races. Keep checkout's PostgreSQL lock/stock validation.
4. Rollback to DB reservation path, reconcile outstanding holds first; never simply reset Redis counters while a campaign is active.

### Phase 3 — View count

1. Introduce day-bucket Redis counters and event IDs; keep DB increments in shadow comparison.
2. Flush deltas through outbox/Kafka and idempotent DB consumer; compare Redis and DB aggregates over a full day.
3. Switch reads to Redis projection only after replay/rebuild and loss-window behavior are accepted.
4. Rollback reads to PostgreSQL; replay unprocessed event IDs before retiring the flusher.

### Phase 4 — Order status realtime

1. Persist order status and outbox row in one transaction.
2. Consume status events into a Redis projection and emit Socket.IO notifications.
3. Compare socket projection with API/DB; preserve polling/fetch-on-reconnect.
4. Rollback by disabling realtime projection only; PostgreSQL status lifecycle remains unchanged.

## Test and load checklist

### Automated cases

- Cart: Redis hit skips DB read; cache miss reads DB; Redis down still reads DB; write invalidates cache; concurrent optimistic add/remove rolls back on API error.
- Lua cart mutation: parallel `add` does not lose increments; `set` and `remove` are atomic; invalid quantity rejected.
- Flash sale: parallel reservations never make stock negative; insufficient/uninitialized key fails; duplicate reservation event is idempotent; timeout releases hold exactly once.
- Checkout/order: competing buyers cannot oversell; DB transaction rollback restores stock; order completion does not decrement stock twice; outbox event is committed atomically with state.
- Kafka: duplicate `eventId` changes DB once; transient failure retries; poison event reaches DLQ; replay is safe; consumer restart resumes without skipping committed work.
- Views: increments are atomic; TTL is set once; flush replay does not double-increment PostgreSQL.
- Redis recovery: restart with AOF; rebuild cart/cache from PostgreSQL; compare projections and verify API behavior while Redis is unavailable.
- Frontend: optimistic add/update/remove, rollback on failure, reconnect refetch, and authorization for socket rooms.

### Load test

Use k6 or an existing load-test runner against a disposable environment. Establish a PostgreSQL-only baseline, then compare the staged cache-aside deployment using the same traffic mix (cart reads, cart mutations, product reads, and concurrent checkout). Record p50/p95/p99, error rate, DB query rate, Redis hit ratio, Kafka lag, and resource usage. Include Redis/Kafka restart and checkout contention tests; do not run the test against production. The acceptance target should be an agreed p95 reduction with no increase in stale-cart, checkout, or stock-conflict errors.

## Chạy local và kiểm tra

```powershell
docker compose up -d postgres redis zookeeper kafka
npm run build -w apps/api
npm run test -w apps/api -- --runInBand cart/cart.service.spec.ts
```

API trong Compose dùng `REDIS_URL=redis://redis:6379`; API chạy trực tiếp trên host mặc định `redis://localhost:6379`. Redis có AOF `everysec` và healthcheck. Cache Redis có thể tắt/mất kết nối mà cart vẫn đọc/ghi PostgreSQL.
