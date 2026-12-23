"use client";

import type { RecordModel } from "pocketbase";
import { useRouter } from "next/navigation";
import CollectionManager, {
  type ManagedField,
} from "../_components/CollectionManager";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import { performanceRecordId } from "../_components/recordIds";

const fields: ManagedField[] = [
  { name: "name", label: "Name", type: "text", required: true },
  {
    name: "date",
    label: "Date and time",
    type: "date",
    required: true,
  },
  {
    name: "season",
    label: "Season",
    type: "relation",
    collection: "confluenceSeasons",
    optionLabel: "season",
    required: true,
  },
  {
    name: "venue",
    label: "Venue",
    type: "relation",
    collection: "confluenceVenues",
    optionLabel: "name",
    required: true,
  },
  {
    name: "ticketInfo",
    label: "Ticket information",
    type: "multiline",
    required: true,
  },
  { name: "miscInfo", label: "Additional information", type: "multiline" },
  { name: "ticketLink", label: "Ticket link", type: "url" },
  { name: "ticketsFree", label: "Free admission", type: "boolean" },
  { name: "performanceNote", label: "Performance notes", type: "multiline" },
  { name: "length", label: "Length (hours)", type: "number" },
  { name: "hasCoverArt", label: "Use cover art", type: "boolean" },
  { name: "coverArtCredit", label: "Cover art credit", type: "text" },
  { name: "multipleArtists", label: "Multiple artists", type: "boolean" },
];

const PerformancesManagement = () => {
  const router = useRouter();

  return (
    <MenuBar>
      <TabBar />
      <CollectionManager
        title="Performances"
        collection="confluencePerformances"
        fields={fields}
        sort="-date"
        createRecordId={performanceRecordId}
        onOpen={(record: RecordModel) =>
          router.push(`/manage/performances/${record.id}`)
        }
      />
    </MenuBar>
  );
};

export default PerformancesManagement;
