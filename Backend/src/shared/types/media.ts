export interface MediaUploadResult {
  resource_type: string;
  secure_url: string;
  public_id: string;
}

export interface StoredMedia {
  type: "image" | "video" | "audio";
  url: string;
  publicId: string;
  thumbnail?: string | null;
}
