const toTimestamp = (value) => {
  const timestamp = new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : 0;
};

export const formatCallDuration = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0));

  if (total < 60) {
    return `${total}s`;
  }

  const minutes = Math.floor(total / 60);
  const remainingSeconds = total % 60;

  if (minutes < 60) {
    return remainingSeconds
      ? `${minutes}m ${remainingSeconds}s`
      : `${minutes}m`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  return remainingMinutes ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
};

export const formatTimelineTime = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isToday) {
    return time;
  }

  return `${date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
  })} ${time}`;
};

export const getCallHistoryLabel = (call, currentUserId) => {
  const isCaller = String(call?.callerId) === String(currentUserId);
  const kind = call?.type === "video" ? "Video" : "Audio";
  const lowerKind = kind.toLowerCase();

  switch (call?.status) {
    case "ended": {
      const duration = formatCallDuration(call.durationSeconds);
      return `${isCaller ? "Outgoing" : "Incoming"} ${lowerKind} call · ${duration}`;
    }
    case "missed":
      return isCaller
        ? `No answer · ${lowerKind} call`
        : `Missed ${lowerKind} call`;
    case "rejected":
      return isCaller
        ? `${kind} call declined`
        : `You declined the ${lowerKind} call`;
    case "failed":
      return `${kind} call failed`;
    default:
      return `${kind} call`;
  }
};

export const isNegativeCall = (call) =>
  ["missed", "rejected", "failed"].includes(call?.status);

export const getMessagePreview = (lastMessage, currentUserId, peerName) => {
  const greeting = peerName ? `Say hi to ${peerName} 👋` : "Say hi 👋";

  if (!lastMessage) {
    return greeting;
  }

  const text = String(lastMessage.text ?? "").trim();
  const hasMedia = Boolean(lastMessage.media);
  const isOwn = String(lastMessage.senderId) === String(currentUserId);

  if (text) {
    return isOwn ? `You: ${text}` : text;
  }

  if (hasMedia) {
    return isOwn ? "You sent a photo" : "Sent a photo";
  }

  return greeting;
};

export const toMessageItem = (message) => ({
  kind: "message",
  id: String(message?._id ?? ""),
  createdAt: message?.createdAt,
  message,
});

export const toCallItem = (call) => ({
  kind: "call",
  id: `call-${String(call?.callId ?? call?._id ?? "")}`,
  createdAt: call?.startedAt ?? call?.createdAt,
  call,
});

export const sortTimeline = (items = []) =>
  [...items].sort((a, b) => {
    const timeDifference = toTimestamp(a.createdAt) - toTimestamp(b.createdAt);

    if (timeDifference !== 0) {
      return timeDifference;
    }

    const firstId = String(a.id);
    const secondId = String(b.id);

    if (firstId === secondId) {
      return 0;
    }

    return firstId < secondId ? -1 : 1;
  });

export const buildTimeline = (messages = [], calls = []) =>
  sortTimeline([
    ...messages.map((message) => toMessageItem(message)),
    ...calls.map((call) => toCallItem(call)),
  ]);

export const appendTimelineItem = (timeline = [], item) => {
  const exists = timeline.some(
    (existing) =>
      existing.kind === item.kind && String(existing.id) === String(item.id),
  );

  if (exists) {
    return timeline;
  }

  return sortTimeline([...timeline, item]);
};

export const removeMessageFromTimeline = (timeline = [], messageId) =>
  timeline.filter(
    (item) => item.kind !== "message" || String(item.id) !== String(messageId),
  );

export const replaceCallsInTimeline = (timeline = [], calls = []) =>
  sortTimeline([
    ...timeline.filter((item) => item.kind !== "call"),
    ...calls.map((call) => toCallItem(call)),
  ]);
