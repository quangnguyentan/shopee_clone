"use client";

import { useLanguage } from "@/src/lib/locale";
import { useEffect, useRef, useState } from "react";
import { CiSearch, useShopeeLogo } from "./Icon";
import TopBar from "./TopBar";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { useRouter } from "next/navigation";
import HeaderCartMenu from "./HeaderCartMenu";
import {
  useGetTodayTopSearchQuery,
  useSuggestKeywordQuery,
} from "@/src/common/api/seach-log.api";

export const HEADER_HEIGHT = 119;

const Header = () => {
  const { t } = useLanguage();
  const router = useRouter();
  const { isAuthRoute, location, logo } = useShopeeLogo();

  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");
  const [showSuggest, setShowSuggest] = useState(false);
  const { data: topKeywords = [] } = useGetTodayTopSearchQuery();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  /** debounce keyword */
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedKeyword(keyword.trim());
    }, 300);
  }, [keyword]);

  /** close suggest when click outside */
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const { data: suggestions = [], isFetching } = useSuggestKeywordQuery(
    debouncedKeyword,
    { skip: !debouncedKeyword },
  );

  const handleSearch = (q?: string) => {
    const value = (q ?? keyword).trim();
    if (!value) return;

    setShowSuggest(false);
    router.push(`/search?q=${encodeURIComponent(value)}`);
  };

  const renderTitle = (() => {
    if (location.includes("/buyer/login")) {
      return t("pages.auth.header.login.title");
    }
    if (location.includes("/buyer/signup")) {
      return t("pages.auth.header.register.title");
    }
    if (location.includes("/buyer/forgot-password")) {
      return t("pages.auth.forgot-password.title");
    }
    return t("pages.auth.header.verify.title");
  })();

  if (isAuthRoute) {
    return (
      <header>
        <div className="mx-auto flex h-20 max-w-screen-xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-24">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <div className="translate-y-1">{logo}</div>
            <h1 className="truncate text-base font-normal sm:text-2xl">
              {renderTitle}
            </h1>
          </div>
          <span className="hidden shrink-0 text-sm text-red-primary sm:inline sm:text-base">
            {t("pages.auth.header.you-need-to-help.title")}
          </span>
        </div>
      </header>
    );
  }

  return (
    <div className="fixed inset-x-0 top-0 z-50 bg-red-gradient">
      <header className="mx-auto flex h-[100px] max-w-screen-xl flex-col px-3 sm:h-[119px] sm:px-6 lg:px-12">
        <div className="flex h-10 items-center sm:h-9">
          <div className="translate-y-1 sm:hidden">{logo}</div>
          <div className="flex-1">
            <TopBar />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 min-w-0 items-center gap-2 sm:justify-between sm:gap-8">
          <div className="hidden translate-y-1 sm:block sm:flex-[1.5]">{logo}</div>

          {/* SEARCH */}
          <div
            className="min-w-0 flex-1 sm:flex-[7] sm:translate-y-1"
            ref={containerRef}
          >
            <div className="relative w-full">
              <Input
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setShowSuggest(true);
                }}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder={t("pages.home.header.search.placeholder")}
                className="w-full rounded-sm bg-white py-4 pl-2 pr-12 text-xs sm:px-3 sm:py-5 sm:pr-20 sm:text-sm"
              />

              <Button
                onClick={() => handleSearch()}
                aria-label={t("pages.home.header.search.placeholder")}
                className="absolute right-1 top-1/2 h-8 w-9 -translate-y-1/2 rounded-sm bg-red-primary sm:h-9 sm:w-16"
              >
                <CiSearch color="white" size={18} />
              </Button>

              {showSuggest && debouncedKeyword && (
                <div className="absolute top-full left-0 w-full bg-white border shadow-md z-50">
                  {isFetching && (
                    <div className="px-4 py-2 text-sm text-gray-400">
                      {t("pages.home.header.search.loading")}
                    </div>
                  )}

                  {!isFetching && suggestions.length === 0 && (
                    <div className="px-4 py-2 text-sm text-gray-400">
                      {t("pages.home.header.search.empty")}
                    </div>
                  )}

                  {suggestions?.map((item) => (
                    <div
                      key={item.keyword}
                      onClick={() => handleSearch(item.keyword)}
                      className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100"
                    >
                      {item.keyword}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden gap-3 text-xs text-white sm:flex">
              {topKeywords.slice(0, 5).map((item) => (
                <span
                  key={item.keyword}
                  className="cursor-pointer hover:underline"
                  onClick={() => handleSearch(item.keyword)}
                >
                  {item.keyword}
                </span>
              ))}
            </div>
          </div>

          <div className="flex w-10 shrink-0 items-center justify-center sm:w-auto sm:flex-1">
            <HeaderCartMenu />
          </div>
        </div>
      </header>
    </div>
  );
};

export default Header;
