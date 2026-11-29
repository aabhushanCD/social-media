import React, { useEffect, useMemo, useState } from "react";
import { Check, Loader2, Play } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { addHighlights } from "../profile.service";

const CreateHighlightDialog = ({ open, onOpenChange, myPost, onCreated }) => {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState(null);
  const [memo, setMemo] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setStep(1);
    setSelected(null);
    setMemo("");
    setSaving(false);
  }, [open]);

  const mediaItems = useMemo(
    () =>
      (myPost ?? []).flatMap((post) =>
        (post.media ?? [])
          .map((media, mediaIndex) => ({
            postId: post._id,
            mediaIndex,
            media,
          }))
          .filter(({ media }) => ["image", "video"].includes(media.type)),
      ),
    [myPost],
  );

  const selectedMedia = selected
    ? mediaItems.find(
        (item) =>
          item.postId === selected.postId &&
          item.mediaIndex === selected.mediaIndex,
      )
    : null;

  const handleCreate = async () => {
    if (!selected || !memo.trim()) {
      return;
    }

    setSaving(true);

    try {
      await addHighlights({
        postId: selected.postId,
        mediaIndex: selected.mediaIndex,
        memo: memo.trim(),
        type: selected.media.type,
      });
      toast.success("Highlight added.");
      onCreated?.();
      onOpenChange?.(false);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not create the highlight. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {step === 1 ? "Select a highlight" : "Name your highlight"}
          </DialogTitle>
          <DialogDescription>
            {step === 1
              ? "Choose media from your posts."
              : "Add a short name for this highlight."}
          </DialogDescription>
        </DialogHeader>

        {step === 1 && (
          <div className="max-h-[55vh] overflow-y-auto pr-1">
            {mediaItems.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center text-sm text-slate-500">
                No image or video media in your posts yet.
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                {mediaItems.map((item) => {
                  const isSelected =
                    selected?.postId === item.postId &&
                    selected?.mediaIndex === item.mediaIndex;
                  const poster = item.media.thumbnail || item.media.url;

                  return (
                    <button
                      key={`${item.postId}-${item.mediaIndex}`}
                      type="button"
                      aria-label={`Select media ${item.mediaIndex + 1}`}
                      aria-pressed={isSelected}
                      onClick={() =>
                        setSelected({
                          postId: item.postId,
                          mediaIndex: item.mediaIndex,
                          media: item.media,
                        })
                      }
                      className={`group relative aspect-square overflow-hidden rounded-lg border-2 transition ${
                        isSelected
                          ? "border-blue-600 ring-2 ring-blue-200"
                          : "border-transparent hover:border-slate-300"
                      }`}
                    >
                      {item.media.type === "video" ? (
                        <>
                          <video
                            src={item.media.url}
                            muted
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 p-1 text-white">
                            <Play size={11} fill="currentColor" />
                          </span>
                        </>
                      ) : (
                        <img
                          src={poster}
                          alt=""
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      )}

                      {isSelected && (
                        <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                          <Check size={13} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col items-center gap-5 py-2">
            <span className="h-24 w-24 overflow-hidden rounded-full border-2 border-slate-200 bg-slate-100 p-[2px]">
              <span className="block h-full w-full overflow-hidden rounded-full">
                {selectedMedia?.media.type === "video" ? (
                  <video
                    src={selectedMedia.media.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={
                      selectedMedia?.media.thumbnail || selectedMedia?.media.url
                    }
                    alt=""
                    className="h-full w-full object-cover"
                  />
                )}
              </span>
            </span>

            <label className="w-full max-w-sm space-y-1.5 text-sm">
              <span className="font-medium text-slate-700">Highlight name</span>
              <Input
                value={memo}
                maxLength={24}
                autoFocus
                placeholder="Travel, friends, food..."
                onChange={(event) => setMemo(event.target.value)}
              />
              <span className="block text-right text-[11px] text-slate-400">
                {memo.length}/24
              </span>
            </label>
          </div>
        )}

        <DialogFooter>
          {step === 2 && (
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => setStep(1)}
            >
              Back
            </Button>
          )}

          {step === 1 ? (
            <Button
              type="button"
              disabled={!selected}
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={() => setStep(2)}
            >
              Next
            </Button>
          ) : (
            <Button
              type="button"
              disabled={saving || !memo.trim()}
              className="bg-blue-600 text-white hover:bg-blue-700"
              onClick={handleCreate}
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Creating
                </>
              ) : (
                "Create highlight"
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CreateHighlightDialog;
