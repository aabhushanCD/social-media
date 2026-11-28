import mongoose from "mongoose";
import { ValidationError } from "../errors/app-error.js";

export const assertObjectId = (value: unknown, field = "id"): string => {
  if (!value || !mongoose.isValidObjectId(value)) {
    throw new ValidationError(`Invalid ${field}`);
  }

  return String(value);
};
