import { ConflictError } from "../../shared/errors/app-error.js";

const includesId = (ids, id) => ids.includes(String(id));

export const assertCanSendRequest = (state, targetId) => {
  if (state.areFriends) {
    throw new ConflictError("Already friends");
  }

  if (includesId(state.actor.sentRequest, targetId)) {
    throw new ConflictError("Friend request already sent");
  }

  if (includesId(state.actor.receivedRequest, targetId)) {
    throw new ConflictError(
      "This user has already sent you a friend request. Accept it instead.",
    );
  }
};

export const assertCanAcceptRequest = (state, friendId) => {
  if (state.areFriends) {
    throw new ConflictError("Already friends");
  }

  if (!includesId(state.actor.receivedRequest, friendId)) {
    throw new ConflictError("No pending friend request from this user");
  }
};
