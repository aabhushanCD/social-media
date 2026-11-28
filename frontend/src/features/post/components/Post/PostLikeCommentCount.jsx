import React from "react";
import { Heart, MessageCircle } from "lucide-react";

const PostLikeCommentCount = ({ likes, currentUser, commentCount = 0 }) => {
  const liked = likes.includes(currentUser.userId);

  return (
    <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5 text-sm text-gray-500">
      <span
        className={`flex items-center gap-1.5 ${liked ? "text-red-500" : ""}`}
      >
        <Heart size={15} fill={liked ? "currentColor" : "none"} />
        {likes.length} {likes.length === 1 ? "like" : "likes"}
      </span>
      <span className="flex items-center gap-1.5">
        <MessageCircle size={15} />
        {commentCount} {commentCount === 1 ? "comment" : "comments"}
      </span>
    </div>
  );
};

export default PostLikeCommentCount;
