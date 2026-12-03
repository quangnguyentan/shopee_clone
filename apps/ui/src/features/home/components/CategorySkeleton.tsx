import { Card, CardContent } from "@/src/components/ui/card";
import { Skeleton } from "@/src/components/ui/skeleton";

export const CategorySkeleton = () => {
  return (
    <Card className="border-none shadow-none !p-0">
      <CardContent className="flex h-[120px] flex-col items-center justify-center gap-2 border border-gray-100 sm:h-40 sm:gap-3">
        <Skeleton className="size-14 rounded-full bg-gray-100 sm:size-20" />
        <Skeleton className="h-3 w-full bg-gray-100" />
      </CardContent>
    </Card>
  );
};
