import FuturePerformances from "./_futurePerformances";
import styles from "./styles.module.scss";
import type { NextPage } from "next";
import { Button } from "@mui/material";
import grabText from "@/grabText";
import EditableElem from "../editableElem";

interface IParams {
  edit?: string;
}

const Home: NextPage<{ searchParams: Promise<IParams> }> = async ({
  searchParams,
}) => {
  const params = await searchParams;
  const editing = params.edit;

  return (
    <main className={styles.main}>
      <div className={styles.cover}>
        <div className={styles.logo} />
      </div>

      <div className={styles.contentSection}>
        <div className={styles.contentTransition} />
        <div className={styles.contentContainer}>
          <div className={styles.content}>
            <EditableElem pageId="home" blockId="intro" editable={!!editing} />
          </div>
        </div>
        <div className={styles.contentContainer}>
          <div className={styles.content}>
            <FuturePerformances />
          </div>
        </div>

        {/* <div className={styles.contentContainer}>
          <div className={styles.content}>
            <h2>Band Members</h2>
            <BandMembers />
          </div>
        </div> */}

        {editing !== "true" && (
          <div
            style={{
              backgroundColor: "rgba(51, 28, 80, 0.5)",
              display: "flex",
              alignItems: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                margin: "1rem",
                justifyContent: "flex-end",
                width: "100%",
              }}
            >
              <Button href="/manage">Manage</Button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};

export default Home;
