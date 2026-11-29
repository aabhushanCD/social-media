import React from "react";
import {
  Bell,
  FilePlus2,
  Heart,
  MessageCircle,
  Share2,
  Trash2,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/utils/getInitials";
import { timeAgo } from "@/utils/constants";

const typeMeta = {
  liked: {
    icon: Heart,
    label: "liked your post",
    iconClass: "bg-red-50 text-red-500",
  },
  comment: {
    icon: MessageCircle,
    label: "commented on your post",
    iconClass: "bg-blue-50 text-blue-500",
  },
  shared: {
    icon: Share2,
    label: "shared your post",
    iconClass: "bg-emerald-50 text-emerald-600",
  },
  newPost: {
    icon: FilePlus2,
    label: "posted something new",
    iconClass: "bg-violet-50 text-violet-600",
  },
};

const NotificationData = ({ item, compact = false, onOpen, onDelete }) => {
  const meta = typeMeta[item.type] ?? {
    icon: Bell,
    label: item.message || "sent you a notification",
    iconClass: "bg-gray-100 text-gray-500",
  };
  const Icon = meta.icon;
  const name = item.senderId?.name || "Someone";
  const isUnread = !item.isRead;

  return (
    <div
      className={`group flex items-start gap-3 transition-colors ${
        compact ? "px-3.5 py-2.5" : "px-5 py-4"
      } ${isUnread ? "bg-blue-50/60" : "bg-white hover:bg-gray-50"}`}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-start gap-3 text-left"
        onClick={() => onOpen?.(item)}
      >
        <span className="relative shrink-0">
          <Avatar className={compact ? "h-9 w-9" : "h-10 w-10"}>
            {item.senderId?.imageUrl ? (
              <AvatarImage src={item.senderId.imageUrl} alt={name} />
            ) : null}
            <AvatarFallback className="bg-gray-200 text-xs font-semibold text-gray-600">
              {getInitials(name)}
            </AvatarFallback>
          </Avatar>

          <span
            className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white ${meta.iconClass}`}
          >
            <Icon size={10} />
          </span>
        </span>

        <span className="min-w-0 flex-1 pt-0.5">
          <span className="block text-sm leading-5 text-gray-800">
            <span className="font-semibold text-gray-900">{name}</span>{" "}
            <span className="text-gray-500">{meta.label}</span>
          </span>
          <span className="mt-0.5 block text-[11px] text-gray-400">
            {timeAgo(item.createdAt)}
          </span>
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-1 pt-1">
        {isUnread && (
          <span
            className="h-2 w-2 rounded-full bg-blue-500"
            aria-label="Unread"
          />
        )}
        <button
          type="button"
          aria-label="Delete notification"
          className="rounded-md p-1 text-gray-400 opacity-100 transition-all hover:bg-red-50 hover:text-red-500 focus:opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
          onClick={(event) => {
            event.stopPropagation();
            onDelete?.(item);
          }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
};

export default NotificationData;
