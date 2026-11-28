import type { StoredMedia } from "../../shared/types/media.js";

export interface PostServiceInput {
  userId: string;
  content?: string;
  files?: Express.Multer.File[];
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
  media: StoredMedia[];
  likes: unknown[];
  comments: unknown[];
  createdAt?: Date;
  updatedAt?: Date;
}
