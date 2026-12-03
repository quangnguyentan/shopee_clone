"use client";

import { useEffect, useState } from "react";
import flash_sale from "@/src/assest/flash_sale.png";
import { TimeBox } from "./TimeBox";
import { Colon } from "./Colon";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/src/components/shared/CarouselList";
import { Card, CardContent } from "@/src/components/ui/card";
import mall from "@/src/assest/mall.png";
import shop_mall_voucher from "@/src/assest/shop_mall_voucher.png";
import Image from "next/image";
import {
  BsLightningFill,
  IoIosArrowForward,
} from "@/src/components/shared/Icon";
import {
  useGetActiveFlashSaleQuery,
  useGetFlashSaleItemsQuery,
} from "@/src/common/api/flash-sale.api";
import { getAssetUrl } from "@/src/lib/assets";
import Link from "next/link";

const FlashSale = () => {
  const { data: flashSale, isLoading: isFlashSaleLoading } =
    useGetActiveFlashSaleQuery();

  const flashSaleId = flashSale?.id;

  const { data: items = [] } = useGetFlashSaleItemsQuery(flashSaleId ?? 0, {
    skip: !flashSaleId,
  });
  const [time, setTime] = useState<number | null>(null);

  useEffect(() => {
    if (!flashSale) return;

    const endTime = Date.now() + flashSale.countdown;
    const updateTime = () => setTime(Math.max(endTime - Date.now(), 0));
    updateTime();
    const id = setInterval(updateTime, 1000);

    return () => clearInterval(id);
  }, [flashSale]);

  const h = Math.floor((time ?? 0) / 3600000);
  const m = Math.floor(((time ?? 0) / 60000) % 60);
  const s = Math.floor(((time ?? 0) / 1000) % 60);

  const pad = (n: number) => n.toString().padStart(2, "0");
  const isTimerLoading = isFlashSaleLoading || (!!flashSale && time === null);

  return (
    <div className="flex flex-col gap-2">
      <div>
        <div className="flex items-center justify-between px-4">
          <div className="flex items-center gap-3 pt-4">
            <div
              className="bg-no-repeat bg-center"
              style={{
                width: 130,
                height: 30,
                backgroundImage: `url(${flash_sale.src})`,
                backgroundSize: "130px 30px",
              }}
            />

            <div className="flex items-center gap-1">
              {isTimerLoading ? (
                <>
                  <TimeBox value="00" isLoading />
                  <Colon />
                  <TimeBox value="00" isLoading />
                  <Colon />
                  <TimeBox value="00" isLoading />
                </>
              ) : flashSale && time !== null ? (
                <>
                  <TimeBox value={pad(h)} />
                  <Colon />
                  <TimeBox value={pad(m)} />
                  <Colon />
                  <TimeBox value={pad(s)} />
                </>
              ) : null}
            </div>
          </div>

          <Link
            href="/flash-sale"
            className="flex items-center justify-center gap-1 text-red-secondary"
          >
            <span className="text-sm">Xem Tất Cả</span>
            <IoIosArrowForward size={14} />
          </Link>
        </div>
        <Carousel
          opts={{
            align: "start",
            containScroll: false,
            dragFree: true,
            skipSnaps: true,
            slidesToScroll: 4,
          }}
          className="w-full"
        >
          <CarouselContent>
            {items.map((item) => (
              <CarouselItem
                key={item.id}
                className="basis-1/2 !p-0 sm:basis-1/3 lg:basis-1/5"
              >
                <Link
                  href={`/product/${item.product_variant.product.id}`}
                  className="block h-full"
                  aria-label={`Xem ${item.product_variant.product.name}`}
                >
                  <Card className="h-60 border-none p-0 shadow-none hover:shadow-lg sm:h-72">
                    <CardContent className="flex h-full flex-col items-center justify-center gap-4 p-0">
                      <div className="relative h-32 w-[90%] sm:h-44">
                        {(() => {
                          const product = item.product_variant.product;
                          const image =
                            product.images?.find((entry) => entry.is_primary) ??
                            product.images?.[0];
                          return (
                            <Image
                              src={getAssetUrl(image?.original ?? image?.url) ?? "/placeholder.png"}
                              alt={product.name}
                              fill
                              unoptimized
                              className="object-cover"
                              sizes="(max-width: 768px) 100vw, 18vw"
                            />
                          );
                        })()}
                        <div className="absolute right-0 top-0 flex items-center gap-1 rounded-bl-md bg-yellow-primary text-lightning">
                          <BsLightningFill size={14} />
                          <span className="text-sm font-semibold">
                            {item.discount_percent}%
                          </span>
                        </div>
                        <Image
                          src={mall}
                          alt="Mall"
                          className="absolute left-0 top-4 h-5 w-6 object-cover"
                        />
                        <Image
                          src={shop_mall_voucher}
                          alt=""
                          className="absolute bottom-0 h-7 w-full object-cover"
                        />
                      </div>
                      <div className="flex w-[70%] flex-col items-center justify-center space-y-2">
                        <strong className="flex gap-0.5 text-base font-normal text-red-primary sm:text-xl">
                          {item.flash_price.toLocaleString("vi-VN")}
                          <span>₫</span>
                        </strong>
                        <div className="relative flex h-4 w-full items-center justify-center">
                          <span className="absolute left-0 top-0 z-30 flex w-full items-center justify-center text-xs font-semibold text-white">
                            CÒN {item.stock}
                          </span>
                          <div className="absolute left-0 top-0 z-10 h-4 w-full rounded-lg bg-red-tertiary" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </CarouselItem>
            ))}
          </CarouselContent>

          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      </div>
    </div>
  );
};

export default FlashSale;
