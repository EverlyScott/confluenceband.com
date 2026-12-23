"use client";

import db, {
  type ConfluencePerformances,
  type ConfluenceVenues,
  type Expand,
} from "@/lib/db";
import pocketbaseErrorMessage from "@/lib/pocketbaseError";
import MenuBar from "./_components/menuBar";
import TabBar from "./_components/tabBar";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Link,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";

type OverviewData = {
  performances: number;
  videos: number;
  seasons: number;
  currentSeason: string | null;
  recent: Expand<ConfluencePerformances, { venue: ConfluenceVenues }>[];
};

const shortcuts = [
  { title: "Add a performance", href: "/manage/performances/new" },
  { title: "Update homepage", href: "/manage/homepage" },
];

const Manage: React.FC = () => {
  const [data, setData] = useState<OverviewData>();
  const [error, setError] = useState<string>();

  const loadOverview = useCallback(async () => {
    setError(undefined);
    try {
      const [performances, videos, seasons, currentSeason, recent] =
        await Promise.all([
          db.collection("confluencePerformances").getList(1, 1),
          db.collection("confluenceVideos").getList(1, 1),
          db.collection("confluenceSeasons").getList(1, 1),
          db.collection("confluenceMeta").getOne("currentSeason"),
          db.collection("confluencePerformances").getList(1, 5, {
            sort: "-date",
            expand: "venue",
          }),
        ]);

      setData({
        performances: performances.totalItems,
        videos: videos.totalItems,
        seasons: seasons.totalItems,
        currentSeason:
          typeof currentSeason.content === "number" ||
          typeof currentSeason.content === "string"
            ? String(currentSeason.content)
            : null,
        recent: recent.items,
      });
    } catch (loadError) {
      setError(
        pocketbaseErrorMessage(
          loadError,
          "Could not load the management overview.",
        ),
      );
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const stats = [
    { label: "Performances", value: data?.performances },
    { label: "Videos", value: data?.videos },
    { label: "Seasons", value: data?.seasons },
  ];

  return (
    <MenuBar>
      <TabBar />
      <Stack spacing={4}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700 }} gutterBottom>
            Overview
          </Typography>
          <Typography color="text.secondary">
            Manage Confluence’s website content and performances.
            {data?.currentSeason
              ? ` Current season: ${data.currentSeason}.`
              : ""}
          </Typography>
        </Box>

        {error && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" onClick={() => void loadOverview()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "repeat(2, minmax(0, 1fr))",
              md: "repeat(3, minmax(0, 1fr))",
            },
            gap: 2,
          }}
        >
          {stats.map(({ label, value }) => (
            <Card key={label}>
              <CardContent>
                <Typography color="text.secondary" variant="body2">
                  {label}
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, mt: 1 }}>
                  {value === undefined ? <Skeleton width={48} /> : value}
                </Typography>
              </CardContent>
            </Card>
          ))}
        </Box>

        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
            Quick actions
          </Typography>
          <Stack direction="row" useFlexGap sx={{ flexWrap: "wrap", gap: 1 }}>
            {shortcuts.map((shortcut) => (
              <Button
                key={shortcut.href}
                href={shortcut.href}
                variant={
                  shortcut.href === "/manage/performances/new"
                    ? "contained"
                    : "outlined"
                }
              >
                {shortcut.title}
              </Button>
            ))}
          </Stack>
        </Box>

        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }} gutterBottom>
            Recent performances
          </Typography>
          {data?.recent.length ? (
            <Stack
              divider={<Box sx={{ borderBottom: 1, borderColor: "divider" }} />}
            >
              {data.recent.map((performance) => (
                <Stack
                  key={performance.id}
                  direction={{ xs: "column", sm: "row" }}
                  spacing={1}
                  sx={{ py: 1.5 }}
                >
                  <Link
                    href={`/manage/performances/${performance.id}`}
                    color="inherit"
                    underline="hover"
                    sx={{ flexGrow: 1, fontWeight: 600 }}
                  >
                    {performance.name}
                  </Link>
                  <Typography color="text.secondary">
                    {new Date(performance.date).toLocaleString()} ·{" "}
                    {performance.expand?.venue?.name ?? "Venue"}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          ) : (
            <Typography color="text.secondary">
              {data
                ? "No performances are recorded yet."
                : "Loading recent performances…"}
            </Typography>
          )}
        </Box>
      </Stack>
    </MenuBar>
  );
};

export default Manage;
