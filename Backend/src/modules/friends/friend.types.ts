export interface FriendState {
  actor: {
    exists: boolean;
    allFriends: string[];
    sentRequest: string[];
    receivedRequest: string[];
  };
  target: {
    exists: boolean;
    allFriends: string[];
    sentRequest: string[];
    receivedRequest: string[];
  };
  areFriends: boolean;
}

export interface FriendRequestInput {
  actorId: string;
  targetId: string;
}

export interface AcceptFriendInput {
  actorId: string;
  friendId: string;
}
