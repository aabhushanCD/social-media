import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getInitials } from "@/utils/getInitials";

const IMAGE_DURATION_MS = 5000;

const HighlightViewer = ({
  open,
  onOpenChange,
  highlights = [],
  initialIndex = 0,
  user,
  isOwn = false,
  onDelete,
}) => {
  const [index, setIndex] = useState(initialIndex);
  const [progress, setProgress] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setIndex(Math.min(initialIndex, Math.max(0, highlights.length - 1)));
    setProgress(0);
    setConfirmOpen(false);
  }, [open, initialIndex, highlights.length]);

  const goNext = useCallback(() => {
    setIndex((previous) => Math.min(previous + 1, highlights.length - 1));
  }, [highlights.length]);

  const goPrevious = useCallback(() => {
    setIndex((previous) => Math.max(previous - 1, 0));
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onOpenChange?.(false);
      } else if (event.key === "ArrowRight") {
        goNext();
      } else if (event.key === "ArrowLeft") {
        goPrevious();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrevious, onOpenChange, open]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const current = highlights[index];

  useEffect(() => {
    if (!open || !current || current.mediaType === "video") {
      return undefined;
    }

    setProgress(0);
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      const nextProgress = Math.min(
        100,
        ((Date.now() - startedAt) / IMAGE_DURATION_MS) * 100,
      );
      setProgress(nextProgress);

      if (nextProgress >= 100) {
        window.clearInterval(timer);
        goNext();
      }
    }, 100);

    return () => window.clearInterval(timer);
  }, [current, goNext, open]);

  if (!open || !current) {
    return null;
  }

  const media = current.mediaUrl ? (
    current.mediaType === "video" ? (
      <video
        key={current.id ?? current.mediaUrl}
        src={current.mediaUrl}
        controls
        autoPlay
        playsInline
        className="max-h-[72vh] w-full bg-black object-contain"
        onTimeUpdate={(event) => {
          const duration = event.currentTarget.duration;
          if (duration) {
            setProgress((event.currentTarget.currentTime / duration) * 100);
          }
        }}
        onEnded={goNext}
      />
    ) : (
      <img
        key={current.id ?? current.mediaUrl}
        src={current.mediaUrl}
        alt={current.memo || "Highlight"}
        className="max-h-[72vh] w-full bg-black object-contain"
      />
    )
  ) : (
    <div className="flex min-h-72 w-full items-center justify-center bg-slate-900 text-sm text-slate-400">
      This highlight media is unavailable.
    </div>
  );

  const handleDelete = async () => {
    if (!current.id) {
      return;
    }

    setDeleting(true);
    const deleted = await onDelete?.(current.id);
    setDeleting(false);

    if (deleted !== false) {
      setConfirmOpen(false);
      onOpenChange?.(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[110] flex flex-col bg-black/95 text-white backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`${current.memo || "Highlight"} viewer`}
      >
        <div className="mx-auto flex w-full max-w-lg items-center gap-1 px-3 pt-3">
          {highlights.map((highlight, itemIndex) => (
            <span
              key={highlight.id ?? `${highlight.postId}-${itemIndex}`}
              className="h-0.5 flex-1 overflow-hidden rounded-full bg-white/30"
            >
              <span
                className="block h-full rounded-full bg-white transition-[width] duration-100"
                style={{
                  width:
                    itemIndex < index
                      ? "100%"
                      : itemIndex === index
                        ? `${progress}%`
                        : "0%",
                }}
              />
            </span>
          ))}
        </div>

        <div className="mx-auto flex w-full max-w-lg items-center gap-3 px-4 py-3">
          <Avatar className="h-9 w-9 border border-white/20">
            {user?.imageUrl ? (
              <AvatarImage src={user.imageUrl} alt={user?.name || "User"} />
            ) : null}
            <AvatarFallback className="bg-white/15 text-xs text-white">
              {getInitials(user?.name || "User")}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user?.name || "User"}
            </p>
            <p className="truncate text-xs text-white/65">
              {current.memo || "Highlight"}
            </p>
          </div>

          {isOwn && current.id && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Highlight options"
                  className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <MoreHorizontal size={20} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="z-[120] w-44"
                style={{ zIndex: 120 }}
              >
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => setConfirmOpen(true)}
                >
                  <Trash2 size={14} />
                  Delete highlight
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <button
            type="button"
            aria-label="Close highlight"
            className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            onClick={() => onOpenChange?.(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 pb-4">
          <div className="relative w-full max-w-lg overflow-hidden rounded-xl">
            {media}

            {index > 0 && (
              <button
                type="button"
                aria-label="Previous highlight"
                className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white transition hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                onClick={goPrevious}
              >
                <ChevronLeft size={22} />
              </button>
            )}

            {index < highlights.length - 1 && (
              <button
                type="button"
                aria-label="Next highlight"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/45 p-2 text-white transition hover:bg-black/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                onClick={goNext}
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="z-[120]" style={{ zIndex: 120 }}>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this highlight?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes “{current.memo || "Highlight"}” from your profile.
              The original post and media are not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={(event) => {
                event.preventDefault();
                void handleDelete();
              }}
            >
              {deleting ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default HighlightViewer;
