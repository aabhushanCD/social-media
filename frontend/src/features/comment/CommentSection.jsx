import React, { memo } from "react";
import { MessageCircle } from "lucide-react";

import CommentInput from "./components/CommentInput";
import CommentListData from "./components/CommentListData";

const CommentSkeleton = () => (
  <div className="space-y-4 p-4" aria-hidden="true">
    {[0, 1, 2].map((item) => (
      <div key={item} className="flex gap-3">
        <div className="h-9 w-9 animate-pulse rounded-full bg-gray-200" />
        <div className="flex-1 space-y-2">
          <div className="h-3 w-24 animate-pulse rounded bg-gray-200" />
          <div className="h-3 w-4/5 animate-pulse rounded bg-gray-100" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-gray-100" />
        </div>
      </div>
    ))}
  </div>
);

const CommentSection = ({
  postId,
  comments,
  setComments,
  updatePostCommentCount,
  loading = false,
  canModerate = false,
}) => (
  <div className="bg-white">
    <CommentInput
      postId={postId}
      setComments={setComments}
      updatePostCommentCount={updatePostCommentCount}
    />

    <div className="border-t border-gray-100">
      {loading ? (
        <CommentSkeleton />
      ) : comments?.length > 0 ? (
        <div className="divide-y divide-gray-100">
          {comments.map((comment) => (
            <CommentListData
              key={comment._id}
              comment={comment}
              setComments={setComments}
              postId={postId}
              updatePostCommentCount={updatePostCommentCount}
              canModerate={canModerate}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-400">
            <MessageCircle size={20} />
          </span>
          <p className="mt-3 text-sm font-medium text-gray-700">
            No comments yet
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Be the first to join the conversation.
          </p>
        </div>
      )}
    </div>
  </div>
);

export default memo(CommentSection);
