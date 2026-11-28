import type { EventEmitter } from "node:events";

export interface PostLikedEvent {
  actorId: string;
  post: {
    _id: unknown;
    creatorId: unknown;
  };
}

export interface CommentCreatedEvent {
  actorId: string;
  post: {
    _id: unknown;
    creatorId: unknown;
  };
  commentId: unknown;
}

export interface PostDeletedEvent {
  postId: unknown;
  userId: string;
}

export interface AppEventMap {
  "post.liked": PostLikedEvent;
  "comment.created": CommentCreatedEvent;
  "post.deleted": PostDeletedEvent;
}

export type AppEventBus = EventEmitter;
