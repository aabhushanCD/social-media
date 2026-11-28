import React from "react";
import { Link } from "react-router-dom";

const ProfilePostsGrid = ({ posts }) => {
  return (
    <>
      {posts?.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 py-4 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post._id}
              to={`/post/${post._id}`}
              aria-label="Open post"
              className="group relative aspect-square cursor-pointer overflow-hidden rounded-md bg-gray-100"
            >
              {post?.media?.length > 0 ? (
                <>
                  {post.media[0].type === "image" ? (
                    <img
                      src={post.media[0].url}
                      alt="post"
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <video
                      src={post.media[0].url}
                      className="w-full h-full object-cover"
                    />
                  )}

                  {post.media.length > 1 && (
                    <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                      +{post.media.length - 1}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-gray-400">
                  No Media
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-10 text-gray-500 text-sm">
          No posts available
        </div>
      )}
    </>
  );
};

export default ProfilePostsGrid;
