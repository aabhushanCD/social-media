export interface PaginationQuery {
  page?: string | number;
  limit?: string | number;
}

export interface PaginatedResult<T> {
  posts: T[];
  totalPosts: number;
  hasMore: boolean;
  userId: string;
}

export interface IdLike {
  toString(): string;
}
