"use client";

import type { ConfluencePerformances, ConfluenceVenues } from "@/lib/db";
import db from "@/lib/db";
import type { Expand } from "@/lib/db";
import { Suspense, useEffect, useState } from "react";
import styles from "./styles.module.scss";
import classNames from "classnames";
import moment from "moment";
import FuturePerformance from "./futurePerformance";

const FuturePerformances: React.FC = () => {
  const [loadingFuturePerformances, setLoadingFuturePerformances] =
    useState(true);
  const [loadingCurrentSeason, setLoadingCurrentSeason] = useState(true);
  const [futurePerformances, setFuturePerformances] = useState<
    Expand<ConfluencePerformances, { venue: ConfluenceVenues }>[]
  >([]);
  const [currentSeason, setCurrentSeason] = useState<number | null>(null);

  useEffect(() => {
    (async () => {
      const performances = await db
        .collection("confluencePerformances")
        .getFullList({ expand: "venue", sort: "date" });

      const futurePerformances = performances.filter((performance) =>
        moment.utc().isSameOrBefore(moment.utc(performance.date), "day"),
      );

      setFuturePerformances(futurePerformances);
      setLoadingFuturePerformances(false);

      const currentSeasonRecord = await db
        .collection("confluenceMeta")
        .getOne("currentSeason");

      const value = currentSeasonRecord.content;
      const season =
        typeof value === "number"
          ? value
          : typeof value === "string" && value.trim()
            ? Number(value)
            : null;
      setCurrentSeason(
        typeof season === "number" && Number.isFinite(season) ? season : null,
      );
      setLoadingCurrentSeason(false);
    })();
  }, []);

  if (loadingFuturePerformances || loadingCurrentSeason) {
    return (
      <>
        <h2>Future Performances</h2>
        {new Array(4).fill("").map((_, i) => {
          return (
            <FuturePerformance
              key={i}
              performanceName="&nbsp;"
              formattedPerformanceTime="&nbsp;"
              venueAddress="&nbsp;"
              ticketInfo="&nbsp;"
              ticketsFree={false}
            />
          );
        })}
        <Suspense>
          <WatchPriorPerformances />
        </Suspense>
      </>
    );
  }

  console.log(currentSeason);

  if (currentSeason === null) {
    return (
      <>
        <h2>Performances</h2>
        <div style={{ maxWidth: "530px" }}>
          <h3>Confluence is currently in our off season!</h3>
          <p>
            Auditions will be held in February 2027 and performances will start
            back up in April 2027.
          </p>
          <p>
            Follow our{" "}
            <a
              href="https://instagram.com/lacrosseconfluence/"
              target="_blank"
              style={{ color: "#ffffff" }}
            >
              Instagram
            </a>{" "}
            for up to date information!
          </p>
        </div>
        <Suspense>
          <WatchPriorPerformances />
        </Suspense>
      </>
    );
  }

  if (futurePerformances.length === 0) {
    return (
      <>
        <h2>Future Performances</h2>
        <h3>There are currently no future performances scheduled.</h3>
        <Suspense>
          <WatchPriorPerformances />
        </Suspense>
      </>
    );
  }

  return (
    <>
      <h2>Future Performances</h2>
      {/* <a
        className={styles.addToCalendar}
        href="webcal://confluenceband.com/api/calendar/confluence.ics"
      >
        Add to Calendar
      </a> */}
      {futurePerformances.map((performance) => {
        return (
          <FuturePerformance
            key={performance.id}
            performanceName={performance.name}
            formattedPerformanceTime={`${moment
              .utc(performance.date)
              .local()
              .format(
                "MMMM Do YYYY h:mm A",
              )}${performance.length ? `-${moment.utc(performance.date).local().add(performance.length, "hours").format("h:mm A")}` : ""}`}
            venueAddress={performance.expand?.venue?.address}
            ticketInfo={performance.ticketInfo}
            miscInfo={performance.miscInfo}
            ticketLink={performance.ticketLink}
            ticketsFree={performance.ticketsFree}
            venueImageUrl={
              performance.expand?.venue?.venueImage
                ? `url("${db.files.getURL(performance.expand.venue, performance.expand.venue.venueImage)}")`
                : undefined
            }
          />
        );
      })}
      <Suspense>
        <WatchPriorPerformances />
      </Suspense>
    </>
  );
};

const WatchPriorPerformances: React.FC = () => {
  return (
    <div className={classNames(styles.performanceContainer, styles.hasLink)}>
      <a href="/player" className={styles.ticketLink}>
        <div className={styles.performance}>
          <div style={{ flexGrow: 1 }}>
            <h3 className={styles.performanceName}>Watch Prior Performances</h3>
          </div>
        </div>
      </a>
    </div>
  );
};

export default FuturePerformances;
