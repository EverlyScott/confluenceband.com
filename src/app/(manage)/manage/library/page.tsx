"use client";

import { useState } from "react";
import { Box, Tab, Tabs } from "@mui/material";
import CollectionManager, {
  type ManagedField,
} from "../_components/CollectionManager";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import { idDate, idSlug } from "../_components/recordIds";
import db from "@/lib/db";

const songFields: ManagedField[] = [
  { name: "title", label: "Title", type: "text", required: true },
  { name: "artist", label: "Artist", type: "text", required: true },
  { name: "writer", label: "Writer", type: "text" },
  {
    name: "originalCopyright",
    label: "Original copyright",
    type: "text",
  },
];

const venueFields: ManagedField[] = [
  { name: "name", label: "Venue name", type: "text", required: true },
  { name: "address", label: "Address", type: "multiline", required: true },
  { name: "venueImage", label: "Venue image", type: "file" },
];

const artistHeaderFields: ManagedField[] = [
  {
    name: "performance",
    label: "Performance",
    type: "relation",
    collection: "confluencePerformances",
    optionLabel: "name",
    required: true,
  },
  { name: "artistName", label: "Artist name", type: "text", required: true },
  { name: "beforeSong", label: "Display before song #", type: "number" },
];

const LibraryManagement = () => {
  const [section, setSection] = useState(0);

  return (
    <MenuBar>
      <TabBar />
      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2 }}>
        <Tabs
          value={section}
          onChange={(_, value: number) => setSection(value)}
          aria-label="Archive setup sections"
        >
          <Tab label="Songs" />
          <Tab label="Venues" />
          <Tab label="Artist headers" />
        </Tabs>
      </Box>
      {section === 0 && (
        <CollectionManager
          key="songs"
          title="Songs"
          collection="confluenceSongs"
          fields={songFields}
          sort="+title"
          createRecordId={(values) => idSlug(values.title, "Song title")}
        />
      )}
      {section === 1 && (
        <CollectionManager
          key="venues"
          title="Venues"
          collection="confluenceVenues"
          fields={venueFields}
          sort="+name"
          createRecordId={(values) => idSlug(values.name, "Venue name")}
        />
      )}
      {section === 2 && (
        <CollectionManager
          key="artist-headers"
          title="Artist headers"
          collection="confluenceArtistHeaders"
          fields={artistHeaderFields}
          sort="+beforeSong"
          createRecordId={async (values) => {
            if (typeof values.performance !== "string" || !values.performance) {
              throw new Error(
                "Choose a performance before creating an artist header.",
              );
            }
            const performance = await db
              .collection("confluencePerformances")
              .getOne(values.performance);
            return `${idDate(performance.date)}-${idSlug(values.artistName, "Artist name")}`;
          }}
        />
      )}
    </MenuBar>
  );
};

export default LibraryManagement;
