import React, { memo } from "react";
import { toast } from "sonner";

import Post from "@/features/post/components/Post";
import { deletePost } from "./postService";

const PostContainer = ({ postsData, setPostData }) => {
  const handlePostUpdated = (updatedPost) => {
    if (!updatedPost?._id) {
      return;
    }

    setPostData((previous) => ({
      ...previous,
      posts: previous.posts.map((post) =>
        post._id === updatedPost._id ? updatedPost : post,
      ),
    }));
  };

  const handlePostDelete = async (postId) => {
    try {
      const response = await deletePost(postId);
      if (response.status === 200) {
        setPostData((previous) => ({
          ...previous,
          posts: previous.posts.filter((post) => post._id !== postId),
        }));
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not delete the post.",
      );
    }
  };

  return (
    <div>
      {postsData?.posts?.length > 0 && (
        <div className="flex flex-col gap-4">
          {postsData.posts.map((post) => (
            <Post
              key={post._id}
              post={post}
              handlePostDelete={handlePostDelete}
              onPostUpdated={handlePostUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default memo(PostContainer);
