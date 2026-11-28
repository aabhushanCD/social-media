import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/features/auth/authContext";
import { getInitials } from "@/utils/getInitials";

import { sendComment } from "../comment.service";

const CommentInput = ({ postId, setComments, updatePostCommentCount }) => {
  const { currentUser } = useAuth();
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  const preview = useMemo(
    () => (file ? URL.createObjectURL(file) : null),
    [file],
  );

  useEffect(
    () => () => {
      if (preview) {
        URL.revokeObjectURL(preview);
      }
    },
    [preview],
  );

  const canSend = Boolean(text.trim() || file) && !loading;

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0];
    if (selected) {
      setFile(selected);
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSendComment = async () => {
    const trimmedText = text.trim();

    if (!trimmedText && !file) {
      toast.error("Write a comment or attach an image first.");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("commentText", trimmedText);
      if (file) {
        formData.append("file", file);
      }

      const response = await sendComment(postId, formData);

      if (response.status === 200) {
        const newComment = response.data.newComment;
        setComments((previous) => [newComment, ...(previous ?? [])]);
        updatePostCommentCount?.(postId, 1);
        setText("");
        removeFile();
        toast.success("Comment added");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not send the comment.",
      );
    } finally {
      setLoading(false);
    }
  };

  const name = currentUser?.name || "You";

  return (
    <div className="flex gap-3 p-4">
      <Avatar className="h-9 w-9 shrink-0">
        {currentUser?.imageUrl ? (
          <AvatarImage src={currentUser.imageUrl} alt={name} />
        ) : null}
        <AvatarFallback className="bg-blue-100 text-xs font-semibold text-blue-700">
          {getInitials(name)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1">
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (canSend) {
                handleSendComment();
              }
            }
          }}
          rows={2}
          placeholder="Write a comment..."
          className="min-h-[52px] resize-none border-gray-200 bg-gray-50 text-sm focus-visible:ring-blue-400"
        />

        {preview && (
          <div className="relative mt-2 inline-block">
            <img
              src={preview}
              alt="Comment attachment preview"
              className="max-h-40 rounded-xl border border-gray-200 object-cover"
            />
            <button
              type="button"
              aria-label="Remove attached image"
              className="absolute right-1.5 top-1.5 rounded-full bg-white p-1 text-gray-600 shadow"
              onClick={removeFile}
            >
              <X size={13} />
            </button>
          </div>
        )}

        <div className="mt-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 gap-1.5 px-2 text-xs text-gray-600"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={15} />
              Image
            </Button>
            <span className="hidden text-[11px] text-gray-400 sm:inline">
              Enter to post
            </span>
          </div>

          <Button
            type="button"
            size="sm"
            disabled={!canSend}
            className="h-8 bg-blue-600 px-3 text-xs text-white hover:bg-blue-700"
            onClick={handleSendComment}
          >
            {loading ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              "Post comment"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default memo(CommentInput);
