import { api } from "@/api/axios";

export const getIceServers = () => api.get("/call/ice");

export const getCallHistory = () => api.get("/call/history");
