import mongoose from "mongoose";
import dotenv from "dotenv";

import { ConnectDB } from "../src/db/ConnectDb.js";
import User from "../src/modules/users/user.model.js";

dotenv.config({ path: ".env" });

const run = async () => {
  await ConnectDB();

  const users = await User.find()
    .select("_id email emailVerifiedAt tokenVersion createdAt")
    .lean();

  let updated = 0;
  let conflicts = 0;

  for (const user of users) {
    const normalizedEmail = String(user.email ?? "")
      .trim()
      .toLowerCase();

    if (!normalizedEmail) {
      continue;
    }

    const existing = await User.findOne({
      _id: { $ne: user._id },
      email: normalizedEmail,
    })
      .select("_id")
      .lean();

    if (existing) {
      conflicts += 1;
      continue;
    }

    const updates: Record<string, unknown> = {};

    if (user.email !== normalizedEmail) {
      updates.email = normalizedEmail;
    }

    if (!user.emailVerifiedAt) {
      updates.emailVerifiedAt = user.createdAt ?? new Date();
    }

    if (typeof user.tokenVersion !== "number") {
      updates.tokenVersion = 0;
    }

    if (Object.keys(updates).length > 0) {
      await User.updateOne({ _id: user._id }, { $set: updates });
      updated += 1;
    }
  }

  console.log(
    `Auth email backfill complete. Updated ${updated} user(s); skipped ${conflicts} duplicate(s).`,
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(
    "Auth email backfill failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
});
