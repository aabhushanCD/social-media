import React from "react";

import { getPostVisibilityOption } from "../post.privacy";

const PostPrivacyBadge = ({
  visibility,
  showLabel = false,
  className = "",
  iconClassName = "",
}) => {
  const option = getPostVisibilityOption(visibility);
  const Icon = option.icon;

  return (
    <span
      title={option.description}
      aria-label={`Post privacy: ${option.label}`}
      className={`inline-flex items-center gap-1 text-[11px] text-gray-400 ${className}`}
    >
      <Icon size={12} className={iconClassName} />
      {showLabel && <span>{option.label}</span>}
    </span>
  );
};

export default PostPrivacyBadge;
