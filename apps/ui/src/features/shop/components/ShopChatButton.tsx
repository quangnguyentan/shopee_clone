"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import { ChevronDown, ChevronUp, MessagesSquare, Send, X } from "lucide-react";
import { toast } from "sonner";
import {
  useGetShopChatMessagesQuery,
  useSendShopChatMessageMutation,
} from "@/src/common/api/chat-message.api";
import { useGetMeQuery } from "@/src/common/api/user.api";
import { useAppSelector } from "@/src/common/hooks/useAppSelector";
import { formatCurrency } from "@/src/common/helper/formatCurrency";
import { cn } from "@/src/lib/utils";

interface ShopChatProductContext {
  name: string;
  imageUrl?: string;
  price?: number | string;
}

interface ShopChatButtonProps {
  shopId: string;
  shopName: string;
  className?: string;
  productContext?: ShopChatProductContext;
}

const ShopChatButton = ({
  shopId,
  shopName,
  className,
  productContext,
}: ShopChatButtonProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated,
  );
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const {
    data: profile,
    isLoading: isProfileLoading,
    isError: isProfileError,
  } = useGetMeQuery(undefined, {
    skip: !isAuthenticated || !open,
  });
  const canChat = isAuthenticated && profile?.role === "buyer";
  const {
    data: messages = [],
    isLoading: areMessagesLoading,
    isError: isMessagesError,
  } = useGetShopChatMessagesQuery(shopId, {
    skip: !open || !canChat,
    pollingInterval: open && canChat ? 5000 : 0,
  });
  const [sendMessage, { isLoading: isSending }] =
    useSendShopChatMessageMutation();

  useEffect(() => {
    if (open) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open]);

  const handleOpen = () => {
    if (!isAuthenticated) {
      router.push(
        `/buyer/login?redirect=${encodeURIComponent(pathname || "/")}`,
      );
      return;
    }
    setOpen(true);
    setMinimized(false);
  };

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage || !canChat) return;

    try {
      await sendMessage({ shopId, message: trimmedMessage }).unwrap();
      setMessage("");
    } catch {
      toast.error("Không thể gửi tin nhắn. Vui lòng thử lại.");
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-sm border border-red-primary px-4 py-2 text-sm text-red-primary hover:bg-red-50",
          className,
        )}
      >
        <MessagesSquare aria-hidden="true" className="size-4 shrink-0" />
        Chat ngay
      </button>

      {open && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label={`Chat với ${shopName}`}
          className={cn(
            "fixed bottom-3 right-3 z-[70] flex w-[min(500px,calc(100vw-1.5rem))] flex-col overflow-hidden border border-gray-200 bg-white shadow-2xl",
            minimized
              ? "h-10"
              : "h-[min(460px,calc(100dvh-1.5rem))]",
          )}
        >
          <header className="flex h-10 shrink-0 items-center justify-between bg-[#ee4d2d] px-3 text-white">
            <div className="flex items-center gap-2 text-sm font-medium">
              <MessagesSquare aria-hidden="true" className="size-4" />
              Chat
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={minimized ? "Mở rộng cửa sổ chat" : "Thu nhỏ cửa sổ chat"}
                onClick={() => setMinimized((value) => !value)}
                className="rounded p-1 hover:bg-white/15"
              >
                {minimized ? (
                  <ChevronUp aria-hidden="true" className="size-4" />
                ) : (
                  <ChevronDown aria-hidden="true" className="size-4" />
                )}
              </button>
              <button
                type="button"
                aria-label="Đóng cửa sổ chat"
                onClick={() => {
                  setOpen(false);
                  setMessage("");
                }}
                className="rounded p-1 hover:bg-white/15"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          </header>

          {!minimized && (
            <div className="flex min-h-0 flex-1">
              <aside className="hidden w-40 shrink-0 border-r border-gray-200 sm:block">
                <h2 className="border-b border-gray-100 px-3 py-3 text-xs font-medium text-gray-500">
                  Cuộc trò chuyện
                </h2>
                <div className="flex gap-2 bg-orange-50 px-3 py-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-red-primary text-xs font-semibold text-white">
                    {shopName.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium text-gray-800">
                      {shopName}
                    </span>
                    <span className="block text-[10px] text-gray-500">
                      Đang xem shop
                    </span>
                  </span>
                </div>
              </aside>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex h-11 shrink-0 items-center justify-between border-b border-gray-100 px-3">
                  <span className="truncate text-xs font-medium text-gray-800">
                    {shopName}
                  </span>
                  <span className="ml-2 shrink-0 text-[10px] text-gray-500">
                    Tin nhắn trực tiếp
                  </span>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto bg-[#fafafa] p-3">
                  {!isAuthenticated || isProfileLoading ? (
                    <p className="pt-8 text-center text-xs text-gray-500">
                      Đang kiểm tra tài khoản...
                    </p>
                  ) : isProfileError ? (
                    <p role="alert" className="pt-8 text-center text-xs text-red-primary">
                      Không thể xác thực tài khoản. Vui lòng thử lại.
                    </p>
                  ) : !canChat ? (
                    <p className="pt-8 text-center text-xs text-gray-600">
                      Chỉ tài khoản người mua mới có thể nhắn tin cho cửa hàng.
                    </p>
                  ) : (
                    <>
                      {areMessagesLoading && (
                        <p className="text-center text-xs text-gray-500">
                          Đang tải tin nhắn...
                        </p>
                      )}
                      {isMessagesError && (
                        <p role="alert" className="text-center text-xs text-red-primary">
                          Không thể tải cuộc trò chuyện.
                        </p>
                      )}
                      {!areMessagesLoading &&
                        !messages.length &&
                        !isMessagesError && (
                          <p className="pt-8 text-center text-xs text-gray-500">
                            Hãy gửi tin nhắn đầu tiên cho cửa hàng.
                          </p>
                        )}
                      {messages.map((entry) => {
                        const isOwnMessage =
                          entry.sender.id === String(profile?.id);
                        return (
                          <div
                            key={entry.id}
                            className={`flex ${
                              isOwnMessage ? "justify-end" : "justify-start"
                            }`}
                          >
                            <p
                              className={`max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-xs ${
                                isOwnMessage
                                  ? "bg-red-primary text-white"
                                  : "bg-white text-gray-800 shadow-sm"
                              }`}
                            >
                              {entry.message}
                            </p>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </>
                  )}
                </div>

                {productContext && (
                  <div className="shrink-0 border-t border-gray-100 px-2 py-2">
                    <p className="mb-1 text-[10px] text-gray-400">
                      Bạn đang trao đổi về sản phẩm này
                    </p>
                    <div className="flex items-center gap-2 bg-gray-50 p-2">
                      {productContext.imageUrl && (
                        <Image
                          src={productContext.imageUrl}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="size-10 shrink-0 object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[10px] text-gray-700">
                          {productContext.name}
                        </p>
                        {productContext.price !== undefined &&
                          Number.isFinite(Number(productContext.price)) && (
                          <p className="text-xs font-medium text-red-primary">
                            ₫{formatCurrency(Number(productContext.price))}
                          </p>
                          )}
                      </div>
                    </div>
                  </div>
                )}

                {canChat && (
                  <form
                    onSubmit={submitMessage}
                    className="flex shrink-0 gap-2 border-t border-gray-100 bg-white p-2"
                  >
                    <input
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      maxLength={2000}
                      aria-label="Tin nhắn"
                      placeholder="Nhập nội dung tin nhắn"
                      className="min-w-0 flex-1 rounded-sm border border-gray-200 px-3 py-2 text-xs outline-none focus:border-red-primary"
                    />
                    <button
                      type="submit"
                      aria-label="Gửi tin nhắn"
                      disabled={!message.trim() || isSending}
                      className="rounded-sm bg-red-primary px-3 text-white disabled:opacity-50"
                    >
                      <Send aria-hidden="true" className="size-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </section>
      )}
    </>
  );
};

export default ShopChatButton;
