import { ApiError } from "./api";
import i18n from "../i18n";

export function fieldErrors(err: unknown): Record<string, string> {
  if (err instanceof ApiError && err.details) {
    return Object.fromEntries(err.details.map((d) => [d.field, d.message]));
  }
  return {};
}

export const messageOf = (err: unknown) =>
  err instanceof ApiError
    ? err.message
    : i18n.t("shared:x.something_went_wrong_please_try_again");
