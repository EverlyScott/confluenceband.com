"use client";

import CollectionManager, {
  type ManagedField,
} from "../_components/CollectionManager";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import { memberRecordId } from "../_components/recordIds";

const instruments = [
  "Vocalist",
  "Keys",
  "Guitar",
  "Bass",
  "Drums",
  "Alto Saxophone",
  "Tenor Saxophone",
  "Baritone Saxophone",
  "Trumpet",
  "Trombone",
  "Fiddle",
  "Aux. Percussion",
  "Director",
];

const fields: ManagedField[] = [
  { name: "name", label: "Name", type: "text", required: true },
  {
    name: "graduationYear",
    label: "Graduation year",
    type: "number",
    required: true,
  },
  {
    name: "instrument",
    label: "Instrument(s)",
    type: "select",
    multiple: true,
    options: instruments.map((instrument) => ({
      value: instrument,
      label: instrument,
    })),
  },
  {
    name: "seasons",
    label: "Seasons",
    type: "relation",
    collection: "confluenceSeasons",
    optionLabel: "season",
    multiple: true,
    required: true,
  },
  { name: "headshot", label: "Headshot", type: "file" },
];

const MembersManagement = () => (
  <MenuBar>
    <TabBar />
    <CollectionManager
      title="Members"
      collection="confluenceMembers"
      fields={fields}
      sort="+name"
      createRecordId={memberRecordId}
    />
  </MenuBar>
);

export default MembersManagement;
