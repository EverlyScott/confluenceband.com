import FuturePerformances from "./_futurePerformances";
import styles from "./styles.module.scss";
import type { NextPage } from "next";
import { Button } from "@mui/material";
import EditableElem from "./_editableElem";

const Home: NextPage = () => {
  return (
    <main className={styles.main}>
      <div className={styles.cover}>
        <div className={styles.logo} />
      </div>

      <div className={styles.contentSection}>
        <div className={styles.contentTransition} />
        <div className={styles.contentContainer}>
          <div className={styles.content}>
            <EditableElem pageId="home" blockId="intro" editable={false} />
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
      </div>
    </main>
  );
};

export default Home;
