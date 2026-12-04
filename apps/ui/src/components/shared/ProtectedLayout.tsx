"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppSelector } from "@/src/common/hooks/useAppSelector";
import { AUTH_ROUTES, PROTECTED_ROUTES } from "@/src/common/constants";
import { Loading } from "./Loading";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, bootstrapped } = useAppSelector((s) => s.auth);
  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  const isProtectedRoute = PROTECTED_ROUTES.some((r) => pathname.startsWith(r));
  useEffect(() => {
    if (!bootstrapped) return;

    if (!isAuthenticated && isProtectedRoute) {
      const returnTo = `${pathname}${window.location.search}`;
      router.replace(
        `/buyer/login?redirect=${encodeURIComponent(returnTo)}`,
      );
    }

    if (isAuthenticated && isAuthRoute) router.replace("/");
  }, [
    bootstrapped,
    isAuthenticated,
    isAuthRoute,
    isProtectedRoute,
    pathname,
    router,
  ]);

  if (!bootstrapped && isProtectedRoute) return <Loading />;
  if (
    (isAuthenticated && isAuthRoute) ||
    (!isAuthenticated && isProtectedRoute)
  )
    return <Loading />;

  return children;
}
