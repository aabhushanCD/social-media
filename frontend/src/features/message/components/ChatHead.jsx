import React from "react";

import { getInitials } from "@/utils/getInitials";

const ChatHead = ({ user }) => {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {user.imageUrl ? (
        <img
          src={user.imageUrl}
          alt={user.name || "User"}
          className="h-10 w-10 rounded-full object-cover ring-2 ring-white/25"
        />
      ) : (
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-sm font-semibold text-white ring-1 ring-white/25">
          {getInitials(user.name || "User")}
        </span>
      )}

      <div className="min-w-0">
        <h1 className="truncate text-sm font-semibold">
          {user.name || "User"}
        </h1>
        <p className="text-[11px] text-white/70">Direct message</p>
      </div>
    </div>
  );
};

export default ChatHead;
