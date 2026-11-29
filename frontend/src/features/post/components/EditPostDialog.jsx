import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";

import { DEFAULT_POST_VISIBILITY } from "../post.privacy";
import { updatePost } from "../postService";
import PostPrivacySelect from "./PostPrivacySelect";

const EditPostDialog = ({ post, open, onOpenChange, onUpdated }) => {
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState(DEFAULT_POST_VISIBILITY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }

    setContent(post?.content ?? "");
    setVisibility(post?.visibility ?? DEFAULT_POST_VISIBILITY);
    setSaving(false);
  }, [open, post?._id, post?.content, post?.visibility]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!post?._id) {
      return;
    }

    if (!content.trim() && !(post.media?.length > 0)) {
      toast.error("Post text cannot be empty.");
      return;
    }

    setSaving(true);

    try {
      const payload = { visibility };

      if (content.trim()) {
        payload.newContent = content;
      }

      const response = await updatePost(post._id, payload);
      const updated = response.data?.post ?? {
        ...post,
        content: content.trim() ? content : post.content,
        visibility,
      };

      onUpdated?.(updated);
      toast.success("Post updated.");
      onOpenChange?.(false);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          "Could not update the post. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Edit post</DialogTitle>
            <DialogDescription>
              Update your post text or choose who can see it.
            </DialogDescription>
          </DialogHeader>

          <Textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            rows={5}
            maxLength={2000}
            placeholder="What's on your mind?"
            className="resize-none"
            disabled={saving}
          />

          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-sm font-medium text-slate-700">
              Who can see this post?
            </span>
            <PostPrivacySelect
              value={visibility}
              onChange={setVisibility}
              disabled={saving}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => onOpenChange?.(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white hover:bg-blue-700"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving
                </>
              ) : (
                "Save changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default EditPostDialog;
