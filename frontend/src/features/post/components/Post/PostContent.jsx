import React from "react";

const PostContent = ({ post, onOpenPost }) => {
  const mediaCount = post.media?.length || 0;

  const handleKeyDown = (event) => {
    if (!onOpenPost || event.target !== event.currentTarget) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onOpenPost();
    }
  };

  return (
    <div
      className={`overflow-hidden rounded-xl bg-white dark:bg-neutral-900 ${
        onOpenPost ? "cursor-pointer" : ""
      }`}
      onClick={onOpenPost}
      onKeyDown={handleKeyDown}
      role={onOpenPost ? "link" : undefined}
      tabIndex={onOpenPost ? 0 : undefined}
      aria-label={onOpenPost ? "Open post" : undefined}
    >
      {/* Post Text */}
      {post.content && (
        <p className="px-4 pb-2 pt-3 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
          {post.content}
        </p>
      )}

      {/* Media Section */}
      {mediaCount > 0 && (
        <div
          className={`grid gap-1 px-2 pb-2 ${
            mediaCount === 1
              ? "grid-cols-1"
              : mediaCount === 2
                ? "grid-cols-2"
                : "grid-cols-2"
          }`}
        >
          {post.media.map((media, index) => (
            <div
              key={index}
              className="relative overflow-hidden rounded-lg bg-black"
              onClick={
                media.type === "video" || media.type === "audio"
                  ? (event) => event.stopPropagation()
                  : undefined
              }
            >
              {media.type === "image" && (
                <img
                  src={media.url}
                  alt="Post media"
                  className="max-h-[420px] h-full w-full object-cover transition duration-300 hover:scale-105"
                />
              )}

              {media.type === "video" && (
                <video
                  src={media.url}
                  controls
                  className="max-h-[420px] w-full rounded-lg object-cover"
                />
              )}

              {media.type === "audio" && (
                <div className="rounded-lg bg-gray-100 p-4 dark:bg-neutral-800">
                  <audio src={media.url} controls className="w-full" />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PostContent;
