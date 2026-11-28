import mongoose from "mongoose";
import { ValidationError } from "../../shared/errors/app-error.js";

export const assertObjectId = (value, field = "id") => {
  if (!value || !mongoose.isValidObjectId(value)) {
    throw new ValidationError(`Invalid ${field}`);
  }

  return value;
};
