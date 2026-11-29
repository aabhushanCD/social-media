import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";

const FriendErrorState = ({ message, onRetry }) => (
  <div
    role="alert"
    className="rounded-2xl border border-red-200 bg-white px-6 py-14 text-center shadow-sm"
  >
    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-500">
      <AlertCircle size={24} />
    </span>
    <h3 className="mt-4 text-lg font-semibold text-gray-900">
      Could not load this section
    </h3>
    <p className="mx-auto mt-1 max-w-sm text-sm text-gray-500">
      {message || "Something went wrong while loading friends."}
    </p>
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="mt-4 gap-1.5"
      onClick={onRetry}
    >
      <RefreshCw size={14} />
      Try again
    </Button>
  </div>
);

export default FriendErrorState;
