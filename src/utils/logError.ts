import { env } from "@/env";

export const logError = (context: string, error: unknown) => {
  const entry = {
    level: "error",
    env: env.NODE_ENV,
    context,
    message: error instanceof Error ? error.message : String(error),
    cause: error instanceof Error ? error.cause : undefined,
  };

  console.error(JSON.stringify(entry, null, 2));
};
