"use client";

import db, { type ConfluenceSeasons } from "@/lib/db";
import pocketbaseErrorMessage from "@/lib/pocketbaseError";
import type { RecordModel } from "pocketbase";
import { Alert, Typography } from "@mui/material";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import CollectionManager, {
  type ManagedField,
} from "../../_components/CollectionManager";
import Breadcrumbs from "../../_components/breadcrumbs";
import MenuBar from "../../_components/menuBar";
import TabBar from "../../_components/tabBar";
import { performanceRecordId } from "../../_components/recordIds";

const fields: ManagedField[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "date", label: "Date and time", type: "date", required: true },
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

const SeasonPerformances = () => {
  const router = useRouter();
  const { season: seasonId } = useParams<{ season: string }>();
  const [season, setSeason] = useState<ConfluenceSeasons>();
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    void db
      .collection("confluenceSeasons")
      .getOne(seasonId)
      .then((record) => {
        if (active) setSeason(record);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            pocketbaseErrorMessage(loadError, "Could not load this season."),
          );
        }
      });
    return () => {
      active = false;
    };
  }, [seasonId]);

  return (
    <MenuBar>
      <TabBar />
      <Breadcrumbs
        links={[
          { path: "/manage", name: "Overview" },
          { path: "/manage/seasons", name: "Seasons" },
          {
            path: `/manage/seasons/${seasonId}`,
            name: season?.season.toString() ?? "Season",
          },
        ]}
      />
      {error && <Alert severity="error">{error}</Alert>}
      {season && (
        <>
          <Typography variant="h5" sx={{ mb: 2, fontWeight: 700 }}>
            Season {season.season}
          </Typography>
          <CollectionManager
            title={`Performances in ${season.season}`}
            collection="confluencePerformances"
            fields={fields}
            sort="-date"
            filter={`season = "${seasonId}"`}
            singular="Performance"
            createRecordId={performanceRecordId}
            onOpen={(record: RecordModel) =>
              router.push(`/manage/performances/${record.id}`)
            }
          />
        </>
      )}
    </MenuBar>
  );
};

export default SeasonPerformances;
