import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellOff, CheckCheck, Loader2, RefreshCw, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useNotifications } from "./NotificationsProvider";
import NotificationData from "./components/NotificationData";

const getGroupLabel = (dateString) => {
  const date = new Date(dateString);
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  );
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  if (date >= startOfToday) {
    return "Today";
  }

  if (date >= startOfYesterday) {
    return "Yesterday";
  }

  return "Earlier";
};

const NotificationSkeleton = () => (
  <div className="divide-y divide-gray-100" aria-hidden="true">
    {[0, 1, 2, 3].map((item) => (
      <div key={item} className="flex gap-3 px-5 py-4">
        <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-3/4 animate-pulse rounded bg-gray-200" />
          <div className="h-2.5 w-1/4 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

const NotificationPage = () => {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markingAll,
    refresh,
    markRead,
    markAllRead,
    removeNotification,
    clearAll,
  } = useNotifications();
  const [filter, setFilter] = useState("all");
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(
    () =>
      filter === "unread"
        ? notifications.filter((item) => !item.isRead)
        : notifications,
    [filter, notifications],
  );

  const groups = useMemo(() => {
    const result = new Map();

    for (const item of filtered) {
      const label = getGroupLabel(item.createdAt);
      if (!result.has(label)) {
        result.set(label, []);
      }
      result.get(label).push(item);
    }

    return [...result.entries()];
  }, [filtered]);

  const handleOpen = (item) => {
    markRead(item._id);

    if (item.postId) {
      navigate(`/post/${item.postId}`);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            Notifications
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {unreadCount > 0
              ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}`
              : "You're all caught up."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            aria-busy={markingAll}
            disabled={unreadCount === 0 || markingAll}
            onClick={markAllRead}
          >
            {markingAll ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <CheckCheck size={14} />
            )}
            {markingAll ? "Marking..." : "Mark all read"}
          </Button>

          {confirmClear ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2 py-1">
              <span className="text-xs font-medium text-red-700">
                Clear all?
              </span>
              <Button
                type="button"
                size="sm"
                className="h-7 bg-red-600 px-2 text-xs text-white hover:bg-red-700"
                onClick={async () => {
                  await clearAll();
                  setConfirmClear(false);
                }}
              >
                Yes
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 px-2 text-xs"
                onClick={() => setConfirmClear(false)}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs text-gray-500 hover:text-red-600"
              disabled={notifications.length === 0}
              onClick={() => setConfirmClear(true)}
            >
              <Trash2 size={14} />
              Clear all
            </Button>
          )}
        </div>
      </div>

      <div className="mb-4 inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm">
        {[
          { key: "all", label: "All", count: notifications.length },
          { key: "unread", label: "Unread", count: unreadCount },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              filter === tab.key
                ? "bg-blue-50 text-blue-700"
                : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
            }`}
            onClick={() => setFilter(tab.key)}
          >
            {tab.label}
            <span className="ml-2 text-xs opacity-70">{tab.count}</span>
          </button>
        ))}
      </div>

      {loading && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <NotificationSkeleton />
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-14 text-center shadow-sm">
          <p className="text-sm font-medium text-gray-800">
            Could not load notifications
          </p>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4 gap-1.5"
            onClick={() => refresh()}
          >
            <RefreshCw size={14} />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <BellOff size={22} />
          </span>
          <h2 className="mt-4 text-base font-semibold text-gray-900">
            {filter === "unread"
              ? "No unread notifications"
              : "No notifications yet"}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {filter === "unread"
              ? "You've read everything. New activity will appear here."
              : "Likes and comments on your posts will appear here."}
          </p>
        </div>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="space-y-6">
          {groups.map(([label, items]) => (
            <section key={label}>
              <h2 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                {label}
              </h2>
              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <NotificationData
                      key={item._id}
                      item={item}
                      onOpen={handleOpen}
                      onDelete={(notification) =>
                        removeNotification(notification._id)
                      }
                    />
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationPage;
