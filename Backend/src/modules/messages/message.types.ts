export interface SendMessageInput {
  userId: string;
  receiverId: string;
  text?: string;
  file?: Express.Multer.File;
}

export interface MessageDto {
  _id: unknown;
  senderId: unknown;
  receiverId: unknown;
  text?: string;
  media?: string | null;
}
