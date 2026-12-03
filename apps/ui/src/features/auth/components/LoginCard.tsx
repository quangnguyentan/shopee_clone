"use client";
import Link from "next/link";
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Form } from "@/src/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import z from "zod";
import { createLoginSchema } from "../types";
import { useLanguage } from "@/src/lib/locale";
import { FormInput } from "@/src/components/shared/FormInput";
import { useMemo, useState } from "react";
import { IconButton } from "@/src/components/shared/IconButton";
import {
  FaFacebook,
  FcGoogle,
  ImQrcode,
  LuEye,
  LuEyeClosed,
} from "@/src/components/shared/Icon";
import { useNavigate } from "@/src/common/constants/navigate.constant";
import { useLoginMutation } from "../../../common/api/auth.api";
import { toast } from "sonner";
import { AUTH_ERROR } from "@/src/common/constants/errors";
import { getErrorMessage } from "@/src/common/helper/handleErrorToast";
import { loginSuccess } from "@/src/common/storage/auth.slice";
import { useAppDispatch } from "@/src/common/hooks/useAppSelector";
import { setMe } from "@/src/common/storage/user.slice";
import { socket } from "@/src/common/config/socket";
import {
  loginWithFacebook,
  loginWithGoogle,
} from "@/src/common/helper/loginRedirect";
import { VerifyEmailRequiredCard } from "./VerifyEmailRequiredCard";

const LoginCard = () => {
  const { t } = useLanguage();
  const loginSchema = useMemo(() => createLoginSchema(t), [t]);
  const authErrorMap = {
    [AUTH_ERROR.USER_NOT_FOUND]: t(
      "pages.auth.login.fail.wrong-username-doest-not-exists",
    ),
    [AUTH_ERROR.INVALID_PASSWORD]: t(
      "pages.auth.login.fail.wrong-username-password.title",
    ),
  };
  const [login, { isLoading }] = useLoginMutation();
  const [isShowPassword, setIsShowPassword] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const dispatch = useAppDispatch();
  const { push, replace } = useNavigate();
  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const isFormValid = form.formState.isValid;
  // 2. Define a submit handler.
  async function onSubmit(values: z.infer<typeof loginSchema>) {
    const loadingToast = toast.loading(t("pages.auth.login.loading.title"));
    try {
      const response = await login({
        identifier: values.username,
        password: values.password,
      }).unwrap();
      toast.dismiss(loadingToast);
      if (!("authenticated" in response)) {
        toast.error(
          "require2FA" in response
            ? "Two-factor verification is required to continue."
            : "Two-factor setup is required to continue.",
        );
        return;
      }

      dispatch(loginSuccess());
      dispatch(setMe({ user: response.user, sessionId: response.sessionId }));
      if (!socket.connected) {
        socket.connect();
        socket.once("connect", () => {
          socket.emit("register_session", response.sessionId);
        });
      } else {
        socket.emit("register_session", response.sessionId);
      }
      const redirect = new URLSearchParams(window.location.search).get(
        "redirect",
      );
      const destination =
        redirect?.startsWith("/") &&
        !redirect.startsWith("//") &&
        !redirect.includes("\\")
          ? redirect
          : "/";
      replace(destination);
      toast.success(t("pages.auth.login.success.title"));
    } catch (err) {
      toast.dismiss(loadingToast);
      const apiError =
        typeof err === "object" && err !== null && "data" in err
          ? (err as { data?: { code?: string; message?: string } })
          : undefined;
      if (
        apiError?.data?.code === AUTH_ERROR.EMAIL_NOT_VERIFIED &&
        apiError.data.message
      ) {
        setUnverifiedEmail(apiError.data.message);
        return;
      }

      toast.error(getErrorMessage(apiError, t, authErrorMap));
    }
  }
  console.log(unverifiedEmail, "unverifiedEmail");
  if (unverifiedEmail) {
    return <VerifyEmailRequiredCard email={unverifiedEmail} />;
  }

  return (
    <Card className="relative my-auto w-full max-w-[25rem] rounded-sm bg-white shadow-lg lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2">
      <CardHeader className="flex items-center justify-center">
        <CardTitle className="text-xl font-medium">
          {t("pages.auth.login.title")}
        </CardTitle>
        <CardAction className="flex items-center">
          <div
            className="relative border-2 py-[11px] px-[14px] mr-[1rem] after:box-border
          border-yellow-primary after:absolute after:content-[''] 
          after:w-[.75rem] after:h-[.75rem] after:border-r-2
          after:border-yellow-primary after:rotate-45 after:-translate-y-1/2 after:transform
          after:-translate-x-1/2 after:top-1/2 after:border-t-2 after:right-[-.85rem] 
          after:bg-foreground-primary bg-foreground-primary"
          >
            <span className="text-[14px] text-yellow-primary font-bold">
              {t("pages.auth.login.with.qrcode.title")}
            </span>
          </div>
          <ImQrcode
            size={40}
            className="text-red-primary"
            onClick={() => push("login/qr")}
          />
        </CardAction>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-3"
          >
            <FormInput
              name="username"
              placeholder={t("pages.auth.login.username.placeholder")}
              className="px-2 rounded-sm"
              formItemClassName="flex flex-col gap-1 h-[3.5rem]"
            />
            <FormInput
              name="password"
              placeholder={t("pages.auth.login.password.placeholder")}
              type={isShowPassword ? "text" : "password"}
              endIcon={
                isShowPassword ? (
                  <LuEye
                    className="cursor-pointer text-muted-foreground"
                    onClick={() => setIsShowPassword(!isShowPassword)}
                  />
                ) : (
                  <LuEyeClosed
                    className="cursor-pointer text-muted-foreground stroke-[1]"
                    onClick={() => setIsShowPassword(!isShowPassword)}
                  />
                )
              }
              className="px-2 rounded-sm"
              formItemClassName="flex flex-col gap-1 h-[3.5rem]"
            />

            <CardFooter className="flex-col gap-4 !p-0">
              <IconButton
                busy={isLoading}
                type="submit"
                className={`w-full bg-red-primary !py-0.5 !rounded-sm text-white uppercase !px-0 ${
                  !isFormValid ? "cursor-not-allowed opacity-70" : ""
                }`}
              >
                {t("pages.auth.login.button-login")}
              </IconButton>
              <Link
                href="/buyer/forgot-password"
                className="w-full cursor-pointer text-start text-xs text-blue-primary hover:underline"
              >
                {t("pages.auth.login.forgot-password.title")}
              </Link>
              <div className="flex items-center w-full gap-4 justify-center">
                <div className="flex-1 bg-gray-primary w-full h-[1px]"></div>
                <span className="text-[12px] text-gray-500/40 uppercase font-medium">
                  {t("pages.auth.login.or.title")}
                </span>
                <div className="flex-1 bg-gray-primary w-full h-[1px]"></div>
              </div>
              <div className="flex items-center justify-center gap-2 w-full">
                <IconButton
                  type="button"
                  variant="outline"
                  className="w-full rounded-sm font-normal"
                  startIcon={<FaFacebook color="#1877F2" size={22} />}
                  onClick={loginWithFacebook}
                >
                  {t("pages.auth.with.facebook.title")}
                </IconButton>
                <IconButton
                  type="button"
                  className="w-full rounded-sm font-normal"
                  variant="outline"
                  startIcon={<FcGoogle size={22} />}
                  onClick={loginWithGoogle}
                >
                  {t("pages.auth.with.google.title")}
                </IconButton>
              </div>
              <div className="flex items-center justify-center gap-1 text-sm">
                <span className="text-gray-secondary">
                  {t("pages.auth.description.register.title")}
                </span>
                <span
                  className="text-red-primary cursor-pointer"
                  onClick={() => push("/buyer/signup")}
                >
                  {t("pages.auth.register.title")}
                </span>
              </div>
            </CardFooter>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default LoginCard;
