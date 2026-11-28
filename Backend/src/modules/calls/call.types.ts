export type CallType = "audio" | "video";

export type CallStatus =
  | "ringing"
  | "connecting"
  | "connected"
  | "ended"
  | "rejected"
  | "missed"
  | "failed";

export interface CallSession {
  callId: string;
  callerId: string;
  receiverId: string;
  type: CallType;
  status: CallStatus;
  startedAt: number;
  answeredAt?: number;
}

export interface StartCallInput {
  callerId: string;
  receiverId: string;
  type: CallType;
}

export interface CallUserSummary {
  _id: unknown;
  name?: string;
  imageUrl?: string;
}
