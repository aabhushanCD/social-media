import { Heart, MessageCircle } from "lucide-react";
import React, { useState } from "react";

import PostLikesDialog from "./PostLikesDialog";

const PostLikeCommentCount = ({
  postId,
  likes,
  currentUser,
  commentCount = 0,
}) => {
  const [likesOpen, setLikesOpen] = useState(false);
  const liked = likes.includes(currentUser.userId);
  const likeLabel = `${likes.length} ${likes.length === 1 ? "like" : "likes"}`;

  return (
    <>
      <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5 text-sm text-gray-500">
        {likes.length > 0 ? (
          <button
            type="button"
            className={`-ml-1.5 flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-red-50 hover:text-red-600 ${
              liked ? "text-red-500" : ""
            }`}
            aria-label="See who liked this post"
            onClick={() => setLikesOpen(true)}
          >
            <Heart size={15} fill={liked ? "currentColor" : "none"} />
            {likeLabel}
          </button>
        ) : (
          <span className="flex items-center gap-1.5">
            <Heart size={15} />
            {likeLabel}
          </span>
        )}

        <span className="flex items-center gap-1.5">
          <MessageCircle size={15} />
          {commentCount} {commentCount === 1 ? "comment" : "comments"}
        </span>
      </div>

      <PostLikesDialog
        open={likesOpen}
        onOpenChange={setLikesOpen}
        postId={postId}
        total={likes.length}
      />
    </>
  );
};

export default PostLikeCommentCount;
