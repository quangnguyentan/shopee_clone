"use client";
import Categories from "@/src/features/home/components/Categories";
import FeatureMenu from "@/src/features/home/components/FeatureMenu";
import FlashSale from "@/src/features/home/components/FlashSale";
import HeroSection from "@/src/features/home/components/HeroSection";
import ProductList from "@/src/features/home/components/ProductList";
import ShopeeMall from "@/src/features/home/components/ShopeeMall";
import TopSearch from "@/src/features/home/components/TopSearch";

const Home = () => {
  return (
    <div>
      <div className="space-y-6 w-full bg-white">
        <div className="mx-auto flex max-w-screen-xl flex-col gap-6 px-3 py-4 sm:gap-8 sm:px-6 sm:py-6 lg:px-12">
          <HeroSection />
          <FeatureMenu />
        </div>
      </div>
      <div className="mx-auto flex max-w-screen-xl flex-col space-y-3 px-3 py-3 sm:space-y-4 sm:px-6 sm:py-4 lg:px-12">
        <div className="bg-white rounded-md w-full">
          <Categories />
        </div>
        <div className="bg-white rounded-md w-full">
          <FlashSale />
        </div>
        <div className="bg-white rounded-md w-full">
          <ShopeeMall />
        </div>
        <div className="bg-white rounded-md w-full">
          <TopSearch />
        </div>
        <div className="rounded-md w-full">
          <ProductList />
        </div>
      </div>
    </div>
  );
};

export default Home;
