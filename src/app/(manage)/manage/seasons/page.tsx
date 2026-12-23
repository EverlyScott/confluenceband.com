"use client";

import type { RecordModel } from "pocketbase";
import { useRouter } from "next/navigation";
import CollectionManager, {
  type ManagedField,
} from "../_components/CollectionManager";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";

const fields: ManagedField[] = [
  { name: "season", label: "Season", type: "number", required: true },
];

const SeasonsManagement = () => {
  const router = useRouter();

  return (
    <MenuBar>
      <TabBar />
      <CollectionManager
        title="Seasons"
        collection="confluenceSeasons"
        fields={fields}
        sort="-season"
        createRecordId={(values) => {
          const seasonId = Number.parseInt(String(values.season), 10);
          if (!Number.isSafeInteger(seasonId)) {
            throw new Error("Season must be a valid whole number.");
          }
          return String(seasonId);
        }}
        onOpen={(record: RecordModel) =>
          router.push(`/manage/seasons/${record.id}`)
        }
      />
    </MenuBar>
  );
};

export default SeasonsManagement;
