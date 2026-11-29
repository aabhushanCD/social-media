import React from "react";

import { Skeleton } from "@/components/ui/skeleton";

import FriendGrid from "./FriendGrid";

const FriendGridSkeleton = ({ count = 6 }) => (
  <div role="status" aria-busy="true" aria-label="Loading friends">
    <span className="sr-only">Loading friends...</span>
    <FriendGrid>
      {Array.from({ length: count }, (_, index) => (
        <article
          key={index}
          aria-hidden="true"
          className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
        >
          <Skeleton className="h-40 w-full rounded-none" />
          <div className="flex flex-1 flex-col p-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="mt-2 h-4 w-1/2" />
            <Skeleton className="mt-auto h-9 w-full" />
          </div>
        </article>
      ))}
    </FriendGrid>
  </div>
);

export default FriendGridSkeleton;
