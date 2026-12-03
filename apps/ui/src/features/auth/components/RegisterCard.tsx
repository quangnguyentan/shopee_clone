/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { Button } from "@/src/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/src/components/ui/card";
import { Form } from "@/src/components/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import z from "zod";
import { createRegisterSchema } from "../types";
import { useLanguage } from "@/src/lib/locale";
import { FormInput } from "@/src/components/shared/FormInput";
import { IconButton } from "@/src/components/shared/IconButton";
import { FaFacebook, FcGoogle } from "@/src/components/shared/Icon";
import { useNavigate } from "@/src/common/constants/navigate.constant";
import { useMemo, useState, useTransition } from "react";
import { DialogBox } from "@/src/components/shared/Dialog";
import { toast } from "sonner";
import { useRegisterMutation } from "@/src/common/api/auth.api";
import { Mail, Send, ShieldCheck } from "lucide-react";
import { AUTH_ERROR } from "@/src/common/constants/errors";
import {
  loginWithFacebook,
  loginWithGoogle,
} from "@/src/common/helper/loginRedirect";

const RegisterCard = () => {
  const { t } = useLanguage();
  const registerSchema = useMemo(() => createRegisterSchema(t), [t]);
  const { push } = useNavigate();

  const [isOpenDialog, setIsOpenDialog] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [register] = useRegisterMutation();

  const form = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    mode: "onChange",
    defaultValues: {
      phone: "",
      email: "",
      password: "",
    },
  });

  const isFormValid = form.formState.isValid;

  const onSubmit = (values: z.infer<typeof registerSchema>) => {
    if (!isOpenDialog) {
      setIsOpenDialog(true);
      return;
    }

    startTransition(async () => {
      try {
        await register(values).unwrap();

        toast.success("OTP has been sent to your email");

        push(`/buyer/verify-email?email=${values.email}`);
      } catch (err: any) {
        const code = err?.data?.code;
        if (
          code === AUTH_ERROR.EMAIL_EXISTS ||
          code === AUTH_ERROR.USER_ALREADY_EXISTS
        ) {
          toast.error(t("pages.auth.register.fail.email-exists"));
          return;
        }
        if (code === AUTH_ERROR.PHONE_EXISTS) {
          toast.error(t("pages.auth.register.fail.phone-exists"));
          return;
        }
        toast.error(err?.data?.message || t("pages.auth.login-or-register.failed"));
      }
    });
  };

  const handleContinue = async () => {
    const valid = await form.trigger();
    if (!valid) return;
    setIsOpenDialog(true);
  };

  return (
    <Card className="relative my-auto w-full max-w-[25rem] rounded-sm bg-white shadow-lg lg:absolute lg:right-0 lg:top-1/2 lg:-translate-y-1/2">
      <CardHeader>
        <CardTitle className="text-xl font-medium">
          {t("pages.auth.register.title")}
        </CardTitle>
      </CardHeader>

      <CardContent>
        <Form {...form}>
          <form
            id="register-form"
            onSubmit={form.handleSubmit(onSubmit)}
            className="flex flex-col gap-3"
          >
            {/* Phone */}
            <FormInput
              className="px-2 rounded-sm"
              name="phone"
              type="tel"
              placeholder={t("pages.auth.register.phone.placeholder")}
            />

            <FormInput
              className="px-2 rounded-sm"
              name="email"
              type="email"
              placeholder="Email"
            />

            <FormInput
              className="px-2 rounded-sm"
              name="password"
              type="password"
              placeholder="Password"
            />

            <CardFooter className="flex-col gap-4 !p-0">
              <Button
                type="button"
                onClick={handleContinue}
                disabled={!isFormValid}
                className="w-full bg-red-primary text-white uppercase rounded-sm"
              >
                {t("pages.auth.register.button-continue")}
              </Button>

              {/* Confirm dialog */}
              <DialogBox
                open={isOpenDialog}
                onOpenChange={setIsOpenDialog}
                className="max-w-[calc(100%-2rem)] overflow-hidden rounded-2xl border-0 bg-white p-0 shadow-2xl sm:max-w-md"
                title={
                  <span className="flex w-full items-center gap-3 bg-[#ee4d2d] px-6 py-5 text-left text-white">
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/15">
                      <Mail className="size-5" />
                    </span>
                    <span className="flex flex-col gap-1">
                      <span className="text-base font-semibold leading-5">
                        Xác nhận email
                      </span>
                      <span className="text-xs font-normal leading-4 text-orange-50">
                        Mã xác minh sẽ được gửi đến hộp thư của bạn
                      </span>
                    </span>
                  </span>
                }
                footer={
                  <div className="flex w-full flex-col-reverse gap-3 px-6 pb-6 pt-4 sm:flex-row sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isPending}
                      onClick={() => setIsOpenDialog(false)}
                      className="h-11 rounded-lg border-gray-200 px-6 text-gray-700 hover:border-orange-200 hover:bg-orange-50"
                    >
                      Hủy bỏ
                    </Button>
                    <Button
                      type="submit"
                      form="register-form"
                      disabled={isPending}
                      className="h-11 rounded-lg bg-[#ee4d2d] px-6 text-white shadow-sm hover:bg-[#d94327]"
                    >
                      {isPending ? (
                        "Đang gửi..."
                      ) : (
                        <>
                          <Send className="size-4" />
                          Gửi mã xác minh
                        </>
                      )}
                    </Button>
                  </div>
                }
              >
                <div className="px-6 pt-5">
                  <p className="text-sm leading-6 text-gray-600">
                    Vui lòng kiểm tra địa chỉ email trước khi tiếp tục.
                  </p>
                  <div className="mt-4 flex items-start gap-3 rounded-xl border border-orange-100 bg-orange-50/80 p-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-[#ee4d2d] shadow-sm">
                      <Mail className="size-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-medium uppercase tracking-wide text-orange-700">
                        Gửi mã xác minh đến
                      </p>
                      <p className="mt-1 break-all text-sm font-semibold text-gray-900">
                        {form.getValues("email")}
                      </p>
                    </div>
                  </div>
                  <p className="mt-4 flex items-center gap-2 text-xs leading-5 text-gray-500">
                    <ShieldCheck className="size-4 shrink-0 text-[#ee4d2d]" />
                    Mã OTP giúp xác minh và bảo vệ tài khoản của bạn.
                  </p>
                </div>
              </DialogBox>

              <div className="flex items-center gap-4">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-xs text-gray-400 uppercase">OR</span>
                <div className="flex-1 h-px bg-gray-200" />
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

              {/* Login */}
              <div className="flex justify-center gap-1 text-sm">
                <span className="text-gray-secondary">
                  {t("pages.auth.description.login.title")}
                </span>
                <span
                  className="text-red-primary cursor-pointer"
                  onClick={() => push("/buyer/login")}
                >
                  {t("pages.auth.login.title")}
                </span>
              </div>
            </CardFooter>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
};

export default RegisterCard;
