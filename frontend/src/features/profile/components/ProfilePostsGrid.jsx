import React from "react";
import { Link } from "react-router-dom";

import PostPrivacyBadge from "@/features/post/components/PostPrivacyBadge";

const ProfilePostsGrid = ({ posts }) => {
  return (
    <>
      {posts?.length > 0 ? (
        <div className="grid grid-cols-3 gap-1.5 py-2 sm:gap-2">
          {posts.map((post) => (
            <Link
              key={post._id}
              to={`/post/${post._id}`}
              aria-label="Open post"
              className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg bg-slate-100"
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

                  {post.visibility && post.visibility !== "public" && (
                    <span className="absolute bottom-2 left-2 rounded-md bg-black/60 px-1.5 py-1 text-white">
                      <PostPrivacyBadge
                        visibility={post.visibility}
                        className="text-white"
                        iconClassName="text-white"
                      />
                    </span>
                  )}
                </>
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                  No media
                </div>
              )}
            </Link>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-10 text-center text-sm text-slate-500">
          No posts available
        </div>
      )}
    </>
  );
};

export default ProfilePostsGrid;
