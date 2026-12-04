import fs from "fs/promises";

export const removeTempFiles = async (paths: Array<string | undefined>) => {
  await Promise.all(
    paths
      .filter((filePath): filePath is string => Boolean(filePath))
      .map(async (filePath) => {
        try {
          await fs.unlink(filePath);
        } catch (error) {
          const code = (error as NodeJS.ErrnoException).code;

          if (code !== "ENOENT") {
            console.error("Failed to remove temporary upload");
          }
        }
      }),
  );
};
