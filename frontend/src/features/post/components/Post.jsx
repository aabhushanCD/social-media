import React, { memo, useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

import CommentSection from "../../comment/CommentSection";
import { getAllComments } from "@/features/comment/comment.service";
import { useAuth } from "@/features/auth/authContext";
import EditPostDialog from "./EditPostDialog";
import PostHead from "./Post/PostHead";
import PostContent from "./Post/PostContent";
import PostLikeCommentCount from "./Post/PostLikeCommentCount";
import PostAction from "./Post/PostAction";

const Post = ({
  post,
  handlePostDelete,
  inlineComments = false,
  mediaLayout = "grid",
  onPostUpdated,
}) => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const [likes, setLikes] = useState(post.likes ?? []);
  const [comments, setComments] = useState(null);
  const [commentCount, setCommentCount] = useState(post.comments?.length ?? 0);
  const [showCommentBox, setShowCommentBox] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(inlineComments);
  const [editing, setEditing] = useState(false);
  const [displayPost, setDisplayPost] = useState(post);

  useEffect(() => {
    setDisplayPost(post);
  }, [post]);

  const loadComments = useCallback(async () => {
    setCommentsLoading(true);

    try {
      const response = await getAllComments(post._id);
      if (response.status === 200) {
        const nextComments = response.data.comments ?? [];
        setComments(nextComments);
        setCommentCount(nextComments.length);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load comments");
    } finally {
      setCommentsLoading(false);
    }
  }, [post._id]);

  useEffect(() => {
    if (inlineComments) {
      loadComments();
    }
  }, [inlineComments, loadComments]);

  const handleFetchComments = () => {
    if (inlineComments) {
      return;
    }

    if (showCommentBox) {
      setShowCommentBox(false);
      return;
    }

    setShowCommentBox(true);

    if (comments === null) {
      loadComments();
    }
  };

  const handleCommentCountChange = (_postId, delta) => {
    setCommentCount((previous) => Math.max(0, previous + delta));
  };

  const creatorId = displayPost.creatorId?._id ?? displayPost.creatorId;
  const canModerate = String(creatorId) === String(currentUser?.userId);

  return (
    <>
      <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <PostHead
          currentUser={currentUser}
          post={displayPost}
          handlePostDelete={handlePostDelete}
          setEditing={canModerate ? () => setEditing(true) : undefined}
        />

        <PostContent
          post={displayPost}
          mediaLayout={mediaLayout}
          onOpenPost={
            inlineComments
              ? undefined
              : () => navigate(`/post/${displayPost._id}`)
          }
        />

        <PostLikeCommentCount
          postId={displayPost._id}
          currentUser={currentUser}
          likes={likes}
          commentCount={commentCount}
        />

        <PostAction
          likes={likes}
          currentUser={currentUser}
          setLikes={setLikes}
          post={displayPost}
          handleFetchComments={handleFetchComments}
        />

        {canModerate && (
          <EditPostDialog
            post={displayPost}
            open={editing}
            onOpenChange={setEditing}
            onUpdated={(updatedPost) => {
              setDisplayPost(updatedPost);
              onPostUpdated?.(updatedPost);
            }}
          />
        )}

        {inlineComments && (
          <section className="border-t border-gray-100">
            <div className="flex items-center justify-between px-4 py-3">
              <h2 className="text-sm font-semibold text-gray-900">Comments</h2>
              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-600">
                {commentCount}
              </span>
            </div>

            <CommentSection
              postId={displayPost._id}
              comments={comments}
              setComments={setComments}
              updatePostCommentCount={handleCommentCountChange}
              loading={commentsLoading}
              canModerate={canModerate}
            />
          </section>
        )}
      </article>

      {!inlineComments && showCommentBox && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => setShowCommentBox(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  Comments
                </h2>
                <p className="text-xs text-gray-500">
                  {commentCount} {commentCount === 1 ? "comment" : "comments"}
                </p>
              </div>

              <button
                type="button"
                aria-label="Close comments"
                className="rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
                onClick={() => setShowCommentBox(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <CommentSection
                postId={displayPost._id}
                comments={comments}
                setComments={setComments}
                updatePostCommentCount={handleCommentCountChange}
                loading={commentsLoading}
                canModerate={canModerate}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default memo(Post);
