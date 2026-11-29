import { api } from "@/api/axios";

export const getMessage = (id) => {
  return api.get(`/message/${id}`);
};
export const getConversations = () => {
  return api.get("/message/conversations");
};
export const messageSentTo = (id, data) => {
  return api.post(`/message/sent/to/${id}`, data);
};
export const deleteMessage = (id, scope) => {
  return api.delete(`/message/${id}`, { params: { scope } });
};
