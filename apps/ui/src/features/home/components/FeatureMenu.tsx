"use client";
import feature_menu_cheap from "@/src/assest/feat_menu_cheap.png";
import feature_menu_special from "@/src/assest/feat_menu_special.png";
import feature_menu_flash_sale from "@/src/assest/feat_menu_flash_sale.png";
import feature_menu_style from "@/src/assest/feat_menu_style.png";
import feature_menu_label from "@/src/assest/feat_menu_label.png";
import feature_menu_voucher from "@/src/assest/feat_menu_voucher.png";
import Image from "next/image";
import { useLanguage } from "@/src/lib/locale";

const FeatureMenu = () => {
  const { t } = useLanguage();

  return (
    <div className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-6 sm:gap-y-0">
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[70%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_cheap}
            alt="feature_menu_cheap"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.shopee-super-cheap")}</span>
        </div>
      </div>
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc1");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[70%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_special}
            alt="feature_menu_special"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.fulfillment-by-shopee")}</span>
        </div>
      </div>
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc2");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[70%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_flash_sale}
            alt="feature_menu_flash_sale"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.shopee-flash-sale")}</span>
        </div>
      </div>
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[70%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_style}
            alt="feature_menu_style"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.shopee-style")}</span>
        </div>
      </div>
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[50%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_label}
            alt="feature_menu_label"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.shopee-rewards")}</span>
        </div>
      </div>
      <div
        className="flex items-center justify-center"
        onClick={() => {
          console.log("abc");
        }}
      >
        <div className="flex w-full cursor-pointer flex-col items-center justify-center gap-2 sm:w-[70%] sm:gap-3">
          <Image
            className="h-10 w-10 object-cover sm:h-[45px] sm:w-[45px]"
            src={feature_menu_voucher}
            alt="feature_menu_voucher"
          />
          <span className="px-1 text-center text-xs sm:text-sm">{t("pages.home.section.shopee-voucher")}</span>
        </div>
      </div>
    </div>
  );
};

export default FeatureMenu;
