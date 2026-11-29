import mongoose from "mongoose";
import dotenv from "dotenv";

import { ConnectDB } from "../src/db/ConnectDb.js";
import Post from "../src/modules/posts/post.model.js";
import { POST_VISIBILITY_LEVELS } from "../src/modules/posts/post.policy.js";

dotenv.config({ path: ".env" });

const run = async () => {
  await ConnectDB();

  const result = await Post.updateMany(
    {
      $or: [
        { visibility: { $exists: false } },
        { visibility: null },
        { visibility: { $nin: POST_VISIBILITY_LEVELS } },
      ],
    },
    { $set: { visibility: "public" } },
  );

  console.log(
    `Post privacy backfill complete. Updated ${result.modifiedCount ?? 0} post(s).`,
  );

  await mongoose.disconnect();
};

run().catch(async (error) => {
  console.error(
    "Post privacy backfill failed:",
    error instanceof Error ? error.message : "Unknown error",
  );
  await mongoose.disconnect();
  process.exitCode = 1;
});
