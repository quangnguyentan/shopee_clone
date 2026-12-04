"use client";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/src/components/shared/CarouselList";
import { Card, CardContent } from "@/src/components/ui/card";
import Link from "next/link";
import truck from "@/src/assest/truck.png";
import shield from "@/src/assest/shield.png";
import return_image from "@/src/assest/return.png";
import deal_banner from "@/src/assest/deal-banner.jpg";
import { IoIosArrowForward } from "@/src/components/shared/Icon";
import Image from "next/image";
import { useGetShopeeMallActiveQuery } from "@/src/common/api/shop.api";
import { getAssetUrl } from "@/src/lib/assets";
import { chunkArray } from "../hooks/useChunkArray";

const ShopeeMall = () => {
  const { data: shops = [] } = useGetShopeeMallActiveQuery(16);
  const pages = chunkArray(shops, 8);

  return (
    <div className="flex flex-col gap-2 px-2 bg-white">
      <div className="flex flex-wrap items-center gap-2 px-3 pt-4 sm:gap-6 sm:px-4">
        <Link
          href="/mall"
          className="text-lg font-medium text-red-secondary hover:text-red-primary"
        >
          SHOPEE MALL
        </Link>

        <div className="hidden items-center gap-4 text-sm text-gray-700 md:flex">
          <span className="flex items-center gap-1">
            <Image src={return_image} alt="" className="w-4 h-4" />
            15 ngày trả hàng
          </span>
          <span className="flex items-center gap-1">
            <Image src={shield} alt="" className="w-4 h-4" />
            Chính hãng 100%
          </span>
          <span className="flex items-center gap-1">
            <Image src={truck} alt="" className="w-4 h-4" />
            Free ship
          </span>
        </div>

        <Link
          href="/mall"
          className="ml-auto flex items-center gap-2 text-red-secondary"
        >
          <span className="text-sm">Xem Tất Cả</span>
          <IoIosArrowForward size={14} />
        </Link>
      </div>

      <div className="flex h-[460px]">
        <div className="hidden h-full w-1/3 md:block">
          <Image
            src={deal_banner}
            alt="deal_banner"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="h-full w-full md:w-2/3">
          <Carousel
            className="h-full"
            opts={{
              align: "start",
              slidesToScroll: 1,
            }}
          >
            <CarouselContent className="h-full">
              {pages.map((page, pageIndex) => (
                <CarouselItem
                  key={`page-${pageIndex}`}
                  className="h-full !basis-full !p-0"
                >
                  <div className="grid h-full min-h-0 grid-cols-2 grid-rows-4 gap-1 p-1 md:grid-cols-4 md:grid-rows-2 md:gap-2 md:p-2">
                    {page.map((shop) => (
                      <Link
                        key={shop.id}
                        href={`/shop/${shop.id}`}
                        className="min-h-0 min-w-0"
                        aria-label={`Xem cửa hàng ${shop.name}`}
                      >
                        <Card className="h-full min-h-0 gap-0 border-none p-0 shadow-none hover:shadow-md">
                          <CardContent className="flex h-full min-h-0 flex-col items-center gap-1 p-1 md:py-0">
                            <div className="relative min-h-0 w-full flex-1 overflow-hidden rounded-sm bg-white">
                              <Image
                                src={getAssetUrl(shop.logo) ?? ""}
                                alt={shop.name}
                                fill
                                sizes="(max-width: 640px) 40vw, 16vw"
                                className="object-contain"
                              />
                            </div>
                            <span className="min-h-8 line-clamp-2 text-center text-xs leading-4 text-red-primary sm:min-h-10 sm:text-sm sm:leading-5 md:text-base md:leading-5">
                              {shop.name}
                            </span>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>

            <CarouselPrevious />
            <CarouselNext />
          </Carousel>
        </div>
      </div>
    </div>
  );
};

export default ShopeeMall;
