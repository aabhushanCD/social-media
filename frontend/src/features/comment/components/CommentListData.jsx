import React, { memo, useEffect, useRef, useState } from "react";
import { Check, Heart, X } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import ToggleMenu from "@/components/ToggleMenu";
import { useAuth } from "@/features/auth/authContext";
import { getInitials } from "@/utils/getInitials";
import { timeAgo } from "@/utils/constants";

import { deleteComment, editComment, likeComments } from "../comment.service";

const CommentListData = ({
  comment,
  setComments,
  postId,
  updatePostCommentCount,
  canModerate = false,
}) => {
  const { currentUser } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingText, setEditingText] = useState("");
  const [saving, setSaving] = useState(false);
  const menuRef = useRef(null);

  const userId = currentUser?.userId;
  const isOwner = String(comment.creatorId?._id) === String(userId);
  const canDelete = isOwner || canModerate;
  const likes = comment.likes ?? [];
  const liked = likes.some((id) => String(id) === String(userId));
  const name = comment.creatorId?.name || "User";

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleDeleteComment = async (commentId) => {
    try {
      const response = await deleteComment(postId, commentId);
      if (response.status === 200) {
        setComments((previous) =>
          (previous ?? []).filter((item) => item._id !== commentId),
        );
        updatePostCommentCount?.(postId, -1);
        toast.success("Comment deleted");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not delete the comment.",
      );
    }
  };

  const startEditing = () => {
    setEditingText(comment.text ?? "");
    setEditing(true);
    setMenuOpen(false);
  };

  const cancelEditing = () => {
    setEditing(false);
    setEditingText("");
  };

  const handleEditComment = async () => {
    if (!editingText.trim()) {
      toast.error("Comment cannot be empty.");
      return;
    }

    setSaving(true);

    try {
      const response = await editComment(editingText, comment._id);
      if (response.status === 200) {
        setComments((previous) =>
          (previous ?? []).map((item) =>
            item._id === comment._id
              ? { ...item, text: response.data.comment.text }
              : item,
          ),
        );
        cancelEditing();
        toast.success("Comment updated");
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not update the comment.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLikeComment = async () => {
    const previousLikes = likes;
    const nextLikes = liked
      ? previousLikes.filter((id) => String(id) !== String(userId))
      : [...previousLikes, userId];

    setComments((previous) =>
      (previous ?? []).map((item) =>
        item._id === comment._id ? { ...item, likes: nextLikes } : item,
      ),
    );

    try {
      const response = await likeComments(comment._id);
      if (response.status === 200) {
        setComments((previous) =>
          (previous ?? []).map((item) =>
            item._id === comment._id
              ? { ...item, likes: response.data.totalLike }
              : item,
          ),
        );
      }
    } catch {
      setComments((previous) =>
        (previous ?? []).map((item) =>
          item._id === comment._id ? { ...item, likes: previousLikes } : item,
        ),
      );
      toast.error("Could not update the like.");
    }
  };

  return (
    <article className="px-4 py-3">
      <div className="flex gap-3">
        <Avatar className="h-9 w-9 shrink-0">
          {comment.creatorId?.imageUrl ? (
            <AvatarImage src={comment.creatorId.imageUrl} alt={name} />
          ) : null}
          <AvatarFallback className="bg-gray-100 text-xs font-semibold text-gray-600">
            {getInitials(name)}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="rounded-2xl bg-gray-50 px-4 py-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-sm font-semibold text-gray-900">
                {name}
              </p>
              <span className="shrink-0 text-[11px] text-gray-400">
                {timeAgo(comment.createdAt)}
              </span>
            </div>

            {editing ? (
              <div className="mt-2 space-y-2">
                <Textarea
                  value={editingText}
                  onChange={(event) => setEditingText(event.target.value)}
                  rows={2}
                  className="min-h-[60px] resize-none border-gray-200 bg-white text-sm"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleEditComment();
                    }
                  }}
                  autoFocus
                />
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 bg-blue-600 px-3 text-xs text-white hover:bg-blue-700"
                    disabled={saving}
                    onClick={handleEditComment}
                  >
                    <Check size={14} />
                    Save
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 px-3 text-xs"
                    onClick={cancelEditing}
                  >
                    <X size={14} />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              comment.text && (
                <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">
                  {comment.text}
                </p>
              )
            )}

            {comment.imageUrl && (
              <img
                src={comment.imageUrl}
                alt="Comment attachment"
                className="mt-2 max-h-64 rounded-xl border border-gray-200 object-cover"
              />
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-4 pl-1 text-xs text-gray-500">
            <button
              type="button"
              aria-label={liked ? "Unlike comment" : "Like comment"}
              className={`flex items-center gap-1 transition-colors hover:text-red-500 ${
                liked ? "text-red-500" : ""
              }`}
              onClick={handleLikeComment}
            >
              <Heart size={14} fill={liked ? "currentColor" : "none"} />
              {likes.length}
            </button>

            {isOwner && !editing && (
              <button
                type="button"
                className="transition-colors hover:text-gray-900"
                onClick={startEditing}
              >
                Edit
              </button>
            )}
          </div>
        </div>

        {canDelete && (
          <ToggleMenu
            menuRef={menuRef}
            setMenuOpen={setMenuOpen}
            isMenuOpen={menuOpen}
            handleDelete={handleDeleteComment}
            setEditing={isOwner ? startEditing : undefined}
            id={comment._id}
            editLabel="Edit comment"
            deleteLabel="Delete comment"
          />
        )}
      </div>
    </article>
  );
};

export default memo(CommentListData);
