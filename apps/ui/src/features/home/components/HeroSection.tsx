"use client";
import Image from "next/image";
import img1 from "@/src/assest/sc.image-up.webp";
import img2 from "@/src/assest/sc.image-down.webp";
import slider_image1 from "@/src/assest/slider_image.webp";
import { Card, CardContent } from "@/src/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselDots,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/src/components/shared/CarouselSection";
import Autoplay from "embla-carousel-autoplay";
const HeroSection = () => {
  return (
    <section className="grid w-full gap-2 md:h-[235px] md:grid-cols-[2fr_1fr]">
      <div className="min-w-0">
        <Carousel
          opts={{
            loop: true,
          }}
          plugins={[
            Autoplay({
              delay: 5000,
            }),
          ]}
        >
          <CarouselContent>
            {Array.from({ length: 5 }).map((_, index) => (
              <CarouselItem key={index}>
                <div>
                  <Card className="!border-none !p-0 m-0!">
                    <CardContent className="w-full !px-0">
                      <div className="relative h-[150px] w-full overflow-hidden sm:h-[210px] md:h-[235px]">
                        <Image
                          src={slider_image1}
                          alt="Ưu đãi nổi bật"
                          fill
                          sizes="(max-width: 768px) 100vw, 66vw"
                          className="object-cover"
                        />
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious aria-orientation="horizontal" />
          <CarouselNext aria-orientation="horizontal" />
          <CarouselDots />
        </Carousel>
      </div>
      <div className="hidden min-w-0 grid-cols-1 gap-2 md:grid">
        <div className="relative h-[113px] overflow-hidden">
          <Image
            src={img1}
            alt="Ưu đãi mua sắm"
            fill
            sizes="34vw"
            className="object-cover"
          />
        </div>
        <div className="relative h-[113px] overflow-hidden">
          <Image
            src={img2}
            alt="Ưu đãi nổi bật"
            fill
            sizes="34vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
