export interface UserSummary {
  _id: unknown;
  name?: string;
  email?: string;
  imageUrl?: string;
}

export interface ProfileUpdateInput {
  userId: string;
  name?: string;
  bio?: string;
  phoneNumber?: string | number;
  address?: string;
  file?: Express.Multer.File;
}

export interface HighlightInput {
  userId: string;
  postId: string;
  mediaIndex: number;
  memo: string;
  type: "image" | "video";
}
