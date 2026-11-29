import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import ToggleMenu from "@/components/ToggleMenu";
import { timeAgo } from "@/utils/constants";

import PostPrivacyBadge from "../PostPrivacyBadge";

const PostHead = ({ currentUser, post, handlePostDelete, setEditing }) => {
  const navigate = useNavigate();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const creatorId = post.creatorId?._id ?? post.creatorId;
  const isOwnPost = String(currentUser?.userId) === String(creatorId);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="flex items-center justify-between border-b border-gray-100 bg-white px-4 py-3">
      <div
        className="-mx-2 -my-1.5 flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-gray-50"
        onClick={() =>
          navigate(!isOwnPost ? `/user/profile/${creatorId}` : "/profile")
        }
      >
        {post.creatorId?.imageUrl ? (
          <img
            src={post.creatorId.imageUrl}
            alt={`${post.creatorId.name}'s profile`}
            className="h-10 w-10 flex-shrink-0 rounded-full border-2 border-gray-100 object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-gray-200 text-sm font-semibold text-gray-600">
            {post.creatorId?.name?.charAt(0) ||
              currentUser?.name?.charAt(0) ||
              "U"}
          </div>
        )}

        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-gray-900">
            {post.creatorId?.name ||
              (isOwnPost ? currentUser?.name : "Unknown user")}
          </p>
          <div className="mt-0.5 flex items-center gap-2">
            <Link
              to={`/post/${post._id}`}
              onClick={(event) => event.stopPropagation()}
              className="inline-block text-xs text-gray-400 transition-colors hover:text-blue-600"
            >
              {timeAgo(post.createdAt)}
            </Link>
            <span className="text-gray-300" aria-hidden="true">
              ·
            </span>
            <span onClick={(event) => event.stopPropagation()}>
              <PostPrivacyBadge visibility={post.visibility} showLabel />
            </span>
          </div>
        </div>
      </div>

      <ToggleMenu
        menuRef={menuRef}
        setMenuOpen={setMenuOpen}
        isMenuOpen={isMenuOpen}
        handleDelete={handlePostDelete}
        setEditing={setEditing}
        id={post._id}
        deleteLabel="Delete post"
      />
    </div>
  );
};

export default PostHead;
