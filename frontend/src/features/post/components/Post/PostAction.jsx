import React from "react";
import { toast } from "sonner";
import { Heart, MessageCircle, Share2 } from "lucide-react";

import { like_dislikePost } from "../../postService";

const actionClass =
  "flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900";

const PostAction = ({
  likes,
  currentUser,
  setLikes,
  post,
  handleFetchComments,
}) => {
  const liked = likes.includes(currentUser.userId);

  const handleShare = async (postId) => {
    const shareUrl = `${window.location.origin}/post/${postId}`;
    const shareData = {
      title: "Check out this post",
      text: "I found something interesting on this platform.",
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        toast.success("Post shared successfully!");
      } else {
        await navigator.clipboard.writeText(shareUrl);
        toast.info("Link copied to clipboard.");
      }
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Error sharing:", error);
        toast.error("Failed to share post.");
      }
    }
  };

  const handleLike = async (postId) => {
    const userId = currentUser.userId;

    setLikes((previousLikes) =>
      liked
        ? previousLikes.filter((id) => id !== userId)
        : [...previousLikes, userId],
    );

    try {
      await like_dislikePost(postId);
    } catch (error) {
      setLikes((previousLikes) =>
        liked
          ? [...previousLikes, userId]
          : previousLikes.filter((id) => id !== userId),
      );
      console.error(error.message);
      toast.error("Failed to update like");
    }
  };

  return (
    <div className="flex gap-1 border-t border-gray-100 px-2 py-1.5">
      <button
        type="button"
        className={`${actionClass} ${liked ? "text-red-500 hover:text-red-600" : ""}`}
        aria-label={liked ? "Unlike post" : "Like post"}
        onClick={() => handleLike(post._id)}
      >
        <Heart size={18} fill={liked ? "currentColor" : "none"} />
        Like
      </button>

      <button
        type="button"
        className={actionClass}
        aria-label="View comments"
        onClick={handleFetchComments}
      >
        <MessageCircle size={18} />
        Comment
      </button>

      <button
        type="button"
        className={actionClass}
        aria-label="Share post"
        onClick={() => handleShare(post._id)}
      >
        <Share2 size={18} />
        Share
      </button>
    </div>
  );
};

export default PostAction;
