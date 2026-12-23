import type { ManagedField } from "./CollectionManager";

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
  { name: "rootUrl", label: "Media URL", type: "url" },
  { name: "artists", label: "Artists", type: "json", table: false },
  { name: "noVideo", label: "No video", type: "boolean" },
  { name: "noAudio", label: "No audio", type: "boolean" },
  { name: "isHidden", label: "Hidden from public", type: "boolean" },
];
