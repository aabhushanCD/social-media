import { useCallback, useEffect, useRef, useState } from "react";

import { getConversationCallHistory } from "@/features/call/call.service";
import { useNotify } from "@/features/notification/NotificationStore";

import { getMessage } from "./message.service";
import {
  appendTimelineItem,
  buildTimeline,
  removeMessageFromTimeline,
  replaceCallsInTimeline,
  toMessageItem,
} from "./message.timeline";

const readError = (error) =>
  error?.response?.data?.message || "Could not load this conversation.";

export const useConversationTimeline = ({ peerId, currentUserId }) => {
  const socket = useNotify();
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(Boolean(peerId));
  const [error, setError] = useState(null);
  const deletedMessageIdsRef = useRef(new Set());

  const fetchCalls = useCallback(async () => {
    if (!peerId) {
      return [];
    }

    const response = await getConversationCallHistory(peerId);
    return response.data?.calls ?? [];
  }, [peerId]);

  const refreshCalls = useCallback(async () => {
    if (!peerId) {
      return;
    }

    try {
      const calls = await fetchCalls();
      setTimeline((previous) => replaceCallsInTimeline(previous, calls));
    } catch (requestError) {
      console.error("Failed to refresh call history:", requestError);
    }
  }, [fetchCalls, peerId]);

  const refresh = useCallback(async () => {
    if (!peerId) {
      setTimeline([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [messagesResult, callsResult] = await Promise.allSettled([
        getMessage(peerId),
        getConversationCallHistory(peerId),
      ]);

      if (messagesResult.status === "rejected") {
        throw messagesResult.reason;
      }

      if (callsResult.status === "rejected") {
        console.error("Failed to load call history:", callsResult.reason);
      }

      const calls =
        callsResult.status === "fulfilled"
          ? (callsResult.value.data?.calls ?? [])
          : [];

      const messages = (messagesResult.value.data?.messages ?? []).filter(
        (message) => !deletedMessageIdsRef.current.has(String(message._id)),
      );

      setTimeline(buildTimeline(messages, calls));
    } catch (requestError) {
      console.error("Failed to load conversation:", requestError);
      setError(readError(requestError));
    } finally {
      setLoading(false);
    }
  }, [peerId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!socket || !peerId) {
      return undefined;
    }

    const handleNewMessage = (message) => {
      if (deletedMessageIdsRef.current.has(String(message?._id))) {
        return;
      }

      const senderId = String(message?.senderId);
      const receiverId = String(message?.receiverId);

      if (senderId !== String(peerId) && receiverId !== String(peerId)) {
        return;
      }

      setTimeline((previous) =>
        appendTimelineItem(previous, toMessageItem(message)),
      );
    };

    const handleMessageDeleted = ({ messageId } = {}) => {
      if (messageId) {
        deletedMessageIdsRef.current.add(String(messageId));
      }

      setTimeline((previous) => removeMessageFromTimeline(previous, messageId));
    };

    const handleCallHistory = (payload = {}) => {
      const callerId = String(payload.callerId);
      const receiverId = String(payload.receiverId);
      const currentId = String(currentUserId);
      const targetId = String(peerId);

      const involvesPeer =
        (callerId === currentId && receiverId === targetId) ||
        (callerId === targetId && receiverId === currentId);

      if (involvesPeer) {
        void refreshCalls();
      }
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("message:deleted", handleMessageDeleted);
    socket.on("call:history", handleCallHistory);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("message:deleted", handleMessageDeleted);
      socket.off("call:history", handleCallHistory);
    };
  }, [socket, peerId, currentUserId, refreshCalls]);

  const removeMessage = useCallback((messageId) => {
    if (messageId) {
      deletedMessageIdsRef.current.add(String(messageId));
    }

    setTimeline((previous) => removeMessageFromTimeline(previous, messageId));
  }, []);

  return {
    timeline,
    loading,
    error,
    refresh,
    refreshCalls,
    removeMessage,
  };
};
