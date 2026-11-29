export interface SendMessageInput {
  userId: string;
  receiverId: string;
  text?: string;
  file?: Express.Multer.File;
}

export type MessageDeleteScope = "me" | "everyone";

export interface DeleteMessageInput {
  userId: string;
  messageId: string;
  scope: MessageDeleteScope;
}

export interface MessageDto {
  _id: unknown;
  senderId: unknown;
  receiverId: unknown;
  text?: string;
  media?: string | null;
  deletedFor?: unknown[];
  deletedForEveryone?: boolean;
  deletedAt?: Date | null;
  deletedBy?: unknown;
}
