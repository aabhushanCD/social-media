import type { StoredMedia } from "../../shared/types/media.js";
import type { PostVisibility } from "./post.policy.js";

export interface PostServiceInput {
  userId: string;
  content?: string;
  visibility?: PostVisibility;
  files?: Express.Multer.File[];
}

export interface PostUpdateInput {
  postId: string;
  userId: string;
  newContent?: string;
  visibility?: PostVisibility;
}

export interface CommentServiceInput {
  postId: string;
  userId: string;
  text?: string;
  file?: Express.Multer.File;
}

export interface PostDto {
  _id: unknown;
  creatorId: unknown;
  content?: string;
  visibility: PostVisibility;
  media: StoredMedia[];
  likes: unknown[];
  comments: unknown[];
  createdAt?: Date;
  updatedAt?: Date;
}
