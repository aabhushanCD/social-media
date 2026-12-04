import React from "react";

import { Skeleton } from "@/components/ui/skeleton";

const MessangerListSkeleton = ({ count = 7 }) => (
  <div role="status" aria-busy="true" aria-label="Loading friends">
    <span className="sr-only">Loading friends...</span>
    {Array.from({ length: count }, (_, index) => (
      <div
        key={index}
        aria-hidden="true"
        className="mb-1 flex items-center gap-3 rounded-xl border-l-2 border-transparent px-3 py-2.5"
      >
        <Skeleton className="h-11 w-11 shrink-0 rounded-full bg-slate-200" />
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3.5 w-2/3 bg-slate-200" />
          <Skeleton className="mt-2 h-3 w-4/5 bg-slate-200" />
        </div>
      </div>
    ))}
  </div>
);

export default MessangerListSkeleton;
