import { EventEmitter } from "node:events";

export const createEventBus = () => new EventEmitter();
