import type { ManagedField } from "./CollectionManager";
import db from "@/lib/db";
import { idDate, idSlug, kebabCase } from "./recordIds";

export const videoFields: ManagedField[] = [
  {
    name: "performance",
    label: "Performance",
    type: "relation",
    collection: "confluencePerformances",
    optionLabel: "name",
    required: true,
    readOnlyOnEdit: true,
  },
  {
    name: "song",
    label: "Song",
    type: "relation",
    collection: "confluenceSongs",
    optionLabel: "title",
    required: true,
  },
  {
    name: "performanceOrder",
    label: "Order",
    type: "number",
    required: true,
  },
  { name: "displayedOrder", label: "Display order", type: "text" },
  { name: "suffix", label: "Suffix", type: "text" },
  { name: "rootUrl", label: "Media URL", type: "url", required: true },
  {
    name: "artists",
    label: "Artists",
    type: "artists",
    collection: "confluenceMembers",
    optionLabel: "name",
    table: false,
  },
  { name: "noVideo", label: "No video", type: "boolean" },
  { name: "noAudio", label: "No audio", type: "boolean" },
  { name: "isHidden", label: "Hidden from public", type: "boolean" },
];

export function videoRootUrl(values: Record<string, unknown>): string {
  if (
    typeof values.performance !== "string" ||
    !values.performance ||
    typeof values.song !== "string" ||
    !values.song ||
    values.performanceOrder === "" ||
    values.performanceOrder === undefined ||
    values.performanceOrder === null
  ) {
    return "";
  }

  const order = Number(values.performanceOrder);
  if (!Number.isSafeInteger(order) || order < 0) {
    return "";
  }

  const songSlug = kebabCase(values.song);
  const suffixValue =
    typeof values.suffix === "string" ? values.suffix.trim() : "";
  const suffixSlug = suffixValue ? kebabCase(suffixValue) : "";
  if (!songSlug || (suffixValue && !suffixSlug)) return "";
  const suffix = suffixSlug ? `-${suffixSlug}` : "";

  return `https://r2.confluenceband.com/${values.performance}/${order}-${songSlug}${suffix}/`;
}

export async function videoRecordId(
  values: Record<string, unknown>,
): Promise<string> {
  if (typeof values.performance !== "string" || !values.performance) {
    throw new Error("Choose a performance before creating its video.");
  }
  if (typeof values.song !== "string" || !values.song) {
    throw new Error("Choose a song before creating its video.");
  }

  const [performance, song] = await Promise.all([
    db.collection("confluencePerformances").getOne(values.performance),
    db.collection("confluenceSongs").getOne(values.song),
  ]);
  const suffix =
    typeof values.suffix === "string" && values.suffix.trim()
      ? `-${idSlug(values.suffix, "Video suffix")}`
      : "";

  return `${idDate(performance.date)}-${idSlug(song.title, "Video name")}${suffix}`;
}
