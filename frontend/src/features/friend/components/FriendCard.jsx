import React from "react";

import { getInitials } from "@/utils/getInitials";

const FriendCard = ({ user, subtitle, action }) => {
  const name = user?.name || "User";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="h-40 w-full overflow-hidden bg-gray-100">
        {user?.imageUrl ? (
          <img
            src={user.imageUrl}
            alt={name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-gray-400">
            {getInitials(name)}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="truncate text-base font-semibold text-gray-900">
          {name}
        </h3>
        <p className="mt-1 min-h-10 text-sm leading-5 text-gray-500">
          {subtitle}
        </p>
        <div className="mt-auto pt-4">{action}</div>
      </div>
    </article>
  );
};

export default FriendCard;
