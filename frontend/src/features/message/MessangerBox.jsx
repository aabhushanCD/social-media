import { Ellipsis, Search, Users } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/features/auth/authContext";
import { useNotify } from "@/features/notification/NotificationStore";

import MessangerListError from "./components/MessangerListError";
import MessangerListSkeleton from "./components/MessangerListSkeleton";
import { getConversations } from "./message.service";
import { getMessagePreview } from "./message.timeline";

const TABS = ["All", "Unread", "Groups", "Communities"];

const MessangerBox = ({
  setMiniChat,
  allUsers,
  selectedUserId,
  setShowMessanger,
  isLoading = false,
  error = "",
  onRetry,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const socket = useNotify();
  const [activeTab, setActiveTab] = useState("All");
  const [previews, setPreviews] = useState({});
  const isFullPage = location.pathname === "/messanger";

  const fetchPreviews = useCallback(async () => {
    try {
      const response = await getConversations();
      const nextPreviews = {};

      for (const conversation of response.data?.conversations ?? []) {
        nextPreviews[String(conversation.peerId)] = conversation.lastMessage;
      }

      setPreviews(nextPreviews);
    } catch (error) {
      console.error("Failed to load conversation previews:", error);
    }
  }, []);

  useEffect(() => {
    void fetchPreviews();
  }, [fetchPreviews]);

  useEffect(() => {
    if (!socket || !currentUser?.userId) {
      return undefined;
    }

    const currentUserId = String(currentUser.userId);

    const handleNewMessage = (message) => {
      const senderId = String(message?.senderId);
      const receiverId = String(message?.receiverId);
      const peerId = senderId === currentUserId ? receiverId : senderId;

      if (!peerId) {
        return;
      }

      setPreviews((previous) => ({
        ...previous,
        [peerId]: message,
      }));
    };

    const handleMessageDeleted = () => {
      void fetchPreviews();
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("message:deleted", handleMessageDeleted);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("message:deleted", handleMessageDeleted);
    };
  }, [socket, currentUser?.userId, fetchPreviews]);

  return (
    <div
      className={`${
        isFullPage ? "h-full" : "h-150 shadow-2xl"
      } flex w-full flex-col bg-white`}
    >
      <header className="border-b border-slate-100 px-4 pb-3 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1
              className={`text-2xl font-bold tracking-tight text-slate-900 ${
                isFullPage ? "cursor-pointer" : ""
              }`}
              onClick={isFullPage ? () => navigate("/home") : undefined}
            >
              Hello&apos;s
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">Your conversations</p>
          </div>

          <button
            type="button"
            aria-label="Conversation options"
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <Ellipsis size={18} />
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 transition focus-within:border-blue-400 focus-within:bg-white">
          <Search size={16} className="shrink-0 text-slate-400" />
          <input
            type="text"
            className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
            placeholder="Search conversations"
          />
        </div>

        <div className="mt-3 flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === tab
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-500 hover:bg-white/60 hover:text-slate-700"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </header>

      <div className="flex items-center justify-between px-4 pb-1 pt-4">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
          Friends
        </p>
        {isLoading && allUsers.length === 0 ? (
          <Skeleton className="h-4 w-7 rounded-full bg-slate-200" />
        ) : (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
            {allUsers.length}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {isLoading && allUsers.length === 0 ? (
          <MessangerListSkeleton />
        ) : error && allUsers.length === 0 ? (
          <MessangerListError message={error} onRetry={onRetry} />
        ) : allUsers.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center px-4 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <Users size={22} />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-700">
              No friends yet
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Add friends to start a conversation.
            </p>
          </div>
        ) : (
          allUsers.map((user) => {
            const isSelected = String(selectedUserId) === String(user._id);
            const preview = getMessagePreview(
              previews[String(user._id)],
              currentUser?.userId,
              user.name,
            );

            return (
              <button
                key={user._id}
                type="button"
                title={preview}
                aria-current={isSelected ? "true" : undefined}
                onClick={() => {
                  setMiniChat({ open: true, user });

                  if (!isFullPage) {
                    setShowMessanger?.(false);
                  }
                }}
                className={`group mb-1 flex w-full items-center gap-3 rounded-xl border-l-2 px-3 py-2.5 text-left transition ${
                  isSelected
                    ? "border-blue-500 bg-blue-50"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-11 w-11 shrink-0 overflow-hidden rounded-full ring-2 ${
                    isSelected ? "ring-blue-200" : "ring-transparent"
                  }`}
                >
                  {user.imageUrl ? (
                    <img
                      src={user.imageUrl}
                      alt={user.name || "User"}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-full w-full items-center justify-center bg-slate-200 text-sm font-semibold text-slate-500">
                      {user.name?.[0]?.toUpperCase() || "?"}
                    </span>
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span
                    className={`block truncate text-sm font-semibold ${
                      isSelected ? "text-blue-700" : "text-slate-800"
                    }`}
                  >
                    {user.name}
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-xs ${
                      isSelected ? "text-blue-600" : "text-slate-500"
                    }`}
                  >
                    {preview}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default MessangerBox;
