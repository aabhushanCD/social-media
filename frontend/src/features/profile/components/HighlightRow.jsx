import React from "react";
import { MoreHorizontal, Plus, Trash2 } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";

const HighlightCover = ({ highlight }) => {
  const cover = highlight.thumbnail || highlight.mediaUrl;

  if (!cover) {
    return (
      <span className="flex h-full w-full items-center justify-center bg-slate-100 text-lg text-slate-400">
        ?
      </span>
    );
  }

  if (highlight.mediaType === "video" && !highlight.thumbnail) {
    return (
      <video
        src={cover}
        muted
        playsInline
        preload="metadata"
        className="h-full w-full object-cover"
      />
    );
  }

  return (
    <img
      src={cover}
      alt={highlight.memo || "Highlight"}
      className="h-full w-full object-cover"
      loading="lazy"
    />
  );
};

const HighlightRow = ({
  highlights = [],
  isOwn = false,
  loading = false,
  onAdd,
  onOpen,
  onDeleteRequest,
}) => {
  if (loading) {
    return (
      <section aria-label="Highlights">
        <div className="mb-3 h-4 w-24 animate-pulse rounded bg-slate-200" />
        <div className="flex gap-5">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="flex flex-col items-center gap-2">
              <Skeleton className="h-20 w-20 rounded-full" />
              <Skeleton className="h-3 w-14" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!isOwn && highlights.length === 0) {
    return null;
  }

  return (
    <section aria-label="Highlights">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Highlights</h2>
        {isOwn && (
          <span className="text-[11px] text-slate-400">Tap + to add</span>
        )}
      </div>

      <div className="-mx-1 flex gap-5 overflow-x-auto px-1 pb-1">
        {isOwn && (
          <button
            type="button"
            onClick={onAdd}
            className="group flex shrink-0 flex-col items-center gap-1.5"
          >
            <span className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-slate-300 bg-white transition-colors group-hover:border-blue-400 group-hover:bg-blue-50">
              <Plus
                size={24}
                className="text-slate-400 group-hover:text-blue-600"
              />
            </span>
            <span className="text-xs text-slate-600">New</span>
          </button>
        )}

        {highlights.map((highlight, index) => (
          <div
            key={highlight.id ?? `${highlight.postId}-${index}`}
            className="group relative flex shrink-0 flex-col items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => onOpen?.(index)}
              aria-label={`Open ${highlight.memo || "highlight"}`}
              className="h-20 w-20 rounded-full bg-gradient-to-tr from-slate-200 via-white to-slate-200 p-[2px] transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <span className="block h-full w-full overflow-hidden rounded-full border-2 border-white bg-slate-100">
                <HighlightCover highlight={highlight} />
              </span>
            </button>

            <span className="max-w-[80px] truncate text-center text-xs text-slate-600">
              {highlight.memo || "Highlight"}
            </span>

            {isOwn && highlight.id && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label={`Options for ${highlight.memo || "highlight"}`}
                    className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm transition-opacity hover:text-red-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                  >
                    <MoreHorizontal size={14} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40">
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => onDeleteRequest?.(highlight)}
                  >
                    <Trash2 size={14} />
                    Delete highlight
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        ))}
      </div>
    </section>
  );
};

export default HighlightRow;
