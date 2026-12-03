"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  useRequestPasswordResetMutation,
  useResetPasswordMutation,
} from "@/src/common/api/auth.api";
import { useLanguage } from "@/src/lib/locale";
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card";
import { Button } from "@/src/components/ui/button";

const getApiError = (error: unknown) => {
  if (!error || typeof error !== "object" || !("data" in error)) return null;
  const data = error.data;
  if (!data || typeof data !== "object" || !("message" in data)) return null;
  const message = data.message;
  return Array.isArray(message)
    ? message.join(", ")
    : typeof message === "string"
      ? message
      : null;
};

const ForgotPasswordCard = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [requestPasswordReset, { isLoading: isRequesting }] =
    useRequestPasswordResetMutation();
  const [resetPassword, { isLoading: isResetting }] =
    useResetPasswordMutation();

  const requestCode = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await requestPasswordReset({ email: email.trim() }).unwrap();
      setCodeSent(true);
    } catch (error) {
      toast.error(
        getApiError(error) ?? t("pages.auth.forgot-password.request-error"),
      );
    }
  };

  const submitNewPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      toast.error(t("pages.auth.forgot-password.invalid-code"));
      return;
    }
    if (newPassword.length < 8) {
      toast.error(t("pages.auth.forgot-password.password-too-short"));
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error(t("pages.auth.forgot-password.password-mismatch"));
      return;
    }

    try {
      await resetPassword({
        email: email.trim(),
        otp,
        newPassword,
      }).unwrap();
      toast.success(t("pages.auth.forgot-password.reset-success"));
      window.location.assign("/buyer/login");
    } catch (error) {
      toast.error(
        getApiError(error) ?? t("pages.auth.forgot-password.reset-error"),
      );
    }
  };

  return (
    <Card className="relative my-auto w-full max-w-[25rem] rounded-sm bg-white shadow-lg lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2">
      <CardHeader>
        <CardTitle className="text-xl font-medium">
          {t("pages.auth.forgot-password.title")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {codeSent ? (
          <>
            <p className="mb-5 text-sm leading-6 text-gray-600">
              {t("pages.auth.forgot-password.code-sent", { email })}
            </p>
            <form
              onSubmit={submitNewPassword}
              className="flex flex-col gap-3"
            >
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder={t("pages.auth.forgot-password.code-placeholder")}
                aria-label={t("pages.auth.forgot-password.code-placeholder")}
                className="h-11 w-full rounded-sm border border-gray-300 px-3 text-sm outline-none focus:border-red-primary"
              />
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                placeholder={t(
                  "pages.auth.forgot-password.new-password-placeholder",
                )}
                aria-label={t(
                  "pages.auth.forgot-password.new-password-placeholder",
                )}
                className="h-11 w-full rounded-sm border border-gray-300 px-3 text-sm outline-none focus:border-red-primary"
              />
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder={t(
                  "pages.auth.forgot-password.confirm-password-placeholder",
                )}
                aria-label={t(
                  "pages.auth.forgot-password.confirm-password-placeholder",
                )}
                className="h-11 w-full rounded-sm border border-gray-300 px-3 text-sm outline-none focus:border-red-primary"
              />
              <Button
                type="submit"
                disabled={isResetting}
                className="h-11 w-full rounded-sm bg-red-primary text-white hover:bg-red-600"
              >
                {isResetting
                  ? t("pages.auth.forgot-password.resetting")
                  : t("pages.auth.forgot-password.reset-button")}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setCodeSent(false);
                  setOtp("");
                  setNewPassword("");
                  setConfirmPassword("");
                }}
                className="text-sm text-blue-primary hover:underline"
              >
                {t("pages.auth.forgot-password.change-email")}
              </button>
            </form>
          </>
        ) : (
          <form onSubmit={requestCode} className="flex flex-col gap-4">
            <p className="text-sm leading-6 text-gray-600">
              {t("pages.auth.forgot-password.instructions")}
            </p>
            <input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("pages.auth.forgot-password.email-placeholder")}
              aria-label={t("pages.auth.forgot-password.email-placeholder")}
              className="h-11 w-full rounded-sm border border-gray-300 px-3 text-sm outline-none focus:border-red-primary"
            />
            <Button
              type="submit"
              disabled={isRequesting}
              className="h-11 w-full rounded-sm bg-red-primary text-white hover:bg-red-600"
            >
              {isRequesting
                ? t("pages.auth.forgot-password.sending")
                : t("pages.auth.forgot-password.send-code")}
            </Button>
          </form>
        )}
        <Link
          href="/buyer/login"
          className="mt-5 block text-center text-sm text-blue-primary hover:underline"
        >
          {t("pages.auth.forgot-password.back-to-login")}
        </Link>
      </CardContent>
    </Card>
  );
};

export default ForgotPasswordCard;
