import mongoose from "mongoose";
import dotenv from "dotenv";
import { getMongoUri } from "../config/env.js";

dotenv.config({ path: ".env" });

export const ConnectDB = async () => {
  try {
    await mongoose.connect(getMongoUri());
    console.log("DB connection succesfull.");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.log("Failed to connect DB!", message);
    process.exit(1);
  }
};
