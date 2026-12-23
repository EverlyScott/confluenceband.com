"use client";

import { useCallback, useEffect, useState } from "react";
import Breadcrumbs from "../../_components/breadcrumbs";
import CollectionManager from "../../_components/CollectionManager";
import { performanceRecordId } from "../../_components/recordIds";
import {
  videoFields,
  videoRecordId,
  videoRootUrl,
} from "../../_components/videoFields";
import MenuBar from "../../_components/menuBar";
import db, { type ConfluencePerformances } from "@/lib/db";
import pocketbaseErrorMessage from "@/lib/pocketbaseError";
import { useParams, useRouter } from "next/navigation";
import { performanceColumns } from "@/app/(manage)/columns";
import FormField from "@/app/(manage)/FormField";
import type { RecordModel } from "pocketbase";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from "@mui/material";

type PerformanceRecord = RecordModel & ConfluencePerformances;

const createEmptyPerformance = (): PerformanceRecord => ({
  id: "",
  collectionId: "",
  collectionName: "confluencePerformances",
  created: "",
  updated: "",
  name: "",
  venue: "",
  season: "",
  date: new Date().toISOString(),
  ticketInfo: "",
  miscInfo: "",
  ticketLink: "",
  performanceNote: "",
  hasCoverArt: false,
  length: 0,
  ticketsFree: false,
  coverArtCredit: "",
});

const Performance = () => {
  const router = useRouter();
  const { performance } = useParams<{ performance: string }>();
  const isNew = performance === "new";
  const [data, setData] = useState<PerformanceRecord>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    setSaved(false);
    if (isNew) {
      setData(createEmptyPerformance());
      setLoading(false);
      return;
    }

    try {
      const record = await db
        .collection("confluencePerformances")
        .getOne(performance, { expand: "season" });
      setData(record);
    } catch (loadError) {
      setError(
        pocketbaseErrorMessage(loadError, "Could not load this performance."),
      );
    } finally {
      setLoading(false);
    }
  }, [isNew, performance]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const submit = async () => {
    if (!data) return;
    setError(undefined);
    setSaved(false);

    if (
      !data.name.trim() ||
      !data.season ||
      !data.venue ||
      !data.date ||
      !data.ticketInfo.trim()
    ) {
      setError(
        "Name, date, season, venue, and ticket information are required.",
      );
      return;
    }

    if (data.ticketLink && !URL.canParse(data.ticketLink)) {
      setError("Enter a valid ticket link.");
      return;
    }

    const payload: Omit<ConfluencePerformances, "id"> = {
      name: data.name.trim(),
      venue: data.venue,
      season: data.season,
      date: data.date,
      length: data.length,
      ticketInfo: data.ticketInfo.trim(),
      miscInfo: data.miscInfo ?? "",
      ticketLink: data.ticketLink ?? "",
      ticketsFree: data.ticketsFree,
      performanceNote: data.performanceNote ?? "",
      hasCoverArt: data.hasCoverArt,
      coverArtCredit: data.coverArtCredit ?? "",
      multipleArtists: data.multipleArtists ?? false,
    };

    setSaving(true);
    try {
      if (isNew) {
        const created = await db
          .collection("confluencePerformances")
          .create({ ...payload, id: performanceRecordId(data) });
        router.replace(`/manage/performances/${created.id}`);
      } else {
        const updated = await db
          .collection("confluencePerformances")
          .update(performance, payload);
        setData(updated);
        setSaved(true);
      }
    } catch (saveError) {
      setError(
        pocketbaseErrorMessage(saveError, "Could not save this performance."),
      );
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    try {
      await db.collection("confluencePerformances").delete(performance);
      router.replace("/manage/performances");
    } catch (deleteError) {
      setError(
        pocketbaseErrorMessage(
          deleteError,
          "Could not delete this performance.",
        ),
      );
      setDeleteOpen(false);
    }
  };

  const seasonName = data?.expand?.season?.season?.toString();

  return (
    <MenuBar>
      <Breadcrumbs
        links={[
          { path: "/manage", name: "Overview" },
          { path: "/manage/performances", name: "Performances" },
          ...(data?.season
            ? [
                {
                  path: `/manage/seasons/${data.season}`,
                  name: seasonName ?? "Season",
                },
              ]
            : []),
          {
            path: isNew
              ? "/manage/performances/new"
              : `/manage/performances/${performance}`,
            name: isNew ? "New performance" : (data?.name ?? "Performance"),
          },
        ]}
      />
      <Stack spacing={2} sx={{ maxWidth: 800, mx: "auto" }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>
          {isNew ? "Add performance" : "Edit performance"}
        </Typography>
        {loading && <CircularProgress aria-label="Loading performance" />}
        {error && <Alert severity="error">{error}</Alert>}
        {saved && (
          <Alert severity="success">Performance changes have been saved.</Alert>
        )}
        {data &&
          !loading &&
          performanceColumns
            .filter((column) => !column.hideInEditMode)
            .map((column) => (
              <FormField<PerformanceRecord | undefined>
                data={data}
                setData={setData}
                column={column}
                key={column.field}
              />
            ))}
        {!loading && data && (
          <DialogActions sx={{ px: 0 }}>
            {!isNew && (
              <Button
                color="error"
                sx={{ mr: "auto" }}
                onClick={() => setDeleteOpen(true)}
              >
                Delete
              </Button>
            )}
            <Button onClick={() => void fetchData()} disabled={saving}>
              Revert
            </Button>
            <Button
              variant="contained"
              onClick={() => void submit()}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save"}
            </Button>
          </DialogActions>
        )}
        {!isNew && data && !loading && (
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 700 }}>
              Individual videos
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 2 }}>
              Manage the songs and media shown for this performance.
            </Typography>
            <CollectionManager
              title="Videos"
              singular="Video"
              collection="confluenceVideos"
              fields={videoFields}
              sort="+performanceOrder"
              filter={`performance="${performance}"`}
              defaultValues={{ performance }}
              autoFillFields={{ rootUrl: videoRootUrl }}
              createRecordId={videoRecordId}
            />
          </Box>
        )}
      </Stack>

      <Dialog open={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <DialogTitle>Delete performance?</DialogTitle>
        <DialogContent>
          This permanently deletes “{data?.name}”. Related videos and artist
          headers will remain and may need reassignment.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteOpen(false)}>Cancel</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => void remove()}
          >
            Delete performance
          </Button>
        </DialogActions>
      </Dialog>
    </MenuBar>
  );
};

export default Performance;
