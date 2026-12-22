import { ClientResponseError } from "pocketbase";

export default function pocketbaseErrorMessage(
  error: unknown,
  fallback: string,
): string {
  if (!(error instanceof ClientResponseError)) {
    return error instanceof Error ? error.message : fallback;
  }

  const message = error.response.message;
  if (typeof message === "string" && message) return message;

  const data = error.response.data;
  if (data && typeof data === "object") {
    const messages = Object.values(data)
      .map((fieldError) =>
        fieldError &&
        typeof fieldError === "object" &&
        "message" in fieldError &&
        typeof fieldError.message === "string"
          ? fieldError.message
          : undefined,
      )
      .filter((fieldMessage): fieldMessage is string => Boolean(fieldMessage));
    if (messages.length) return messages.join(" ");
  }

  return error.status
    ? `PocketBase request failed (HTTP ${error.status}).`
    : fallback;
}
