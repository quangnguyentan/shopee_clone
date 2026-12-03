import { Category } from "@/src/common/types/category.type";
import { Card, CardContent } from "@/src/components/ui/card";
import Image from "next/image";
import { getAssetUrl } from "@/src/lib/assets";
import { createShopeeSlug } from "@/src/lib/utils";
import Link from "next/link";

export const CategoryItem = ({ category }: { category: Category }) => {
  const imageUrl = getAssetUrl(category.imageUrl ?? undefined);
  const categoryUrl = createShopeeSlug(
    category.name,
    "cat",
    category.id
  );
  return (
    <Link href={`/${categoryUrl}`}>
      <Card className="border-none shadow-none !p-0">
        <CardContent
          className="flex h-[120px] cursor-pointer flex-col items-center justify-center gap-2 border border-gray-100 !p-0 hover:shadow-md sm:h-40 sm:gap-3"
        >
          <div className="size-14 overflow-hidden rounded-full bg-gray-100 sm:size-20">
            {imageUrl ? (
              <Image
                src={imageUrl}
                alt={category.name}
                width={80}
                height={80}
                className="object-cover"
                draggable={false}
              />
            ) : null}
          </div>

          <p className="h-8 line-clamp-2 px-1 text-center text-xs sm:h-10 sm:text-sm">
            {category.name}
          </p>
        </CardContent>
      </Card >
    </Link>
  );
};
