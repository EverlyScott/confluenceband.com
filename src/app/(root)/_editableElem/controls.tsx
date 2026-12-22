"use client";

import { Button } from "@mui/material";
import styles from "./styles.module.scss";
import { useCallback, useContext, useState } from "react";
import editorContext from "./editorContext";
import db from "@/lib/db";
import { getHomepageIntro } from "@/lib/grabText";
import { Alert, Snackbar } from "@mui/material";

interface IProps {
  pageId: string;
  blockId: string;
}

const Controls: React.FC<IProps> = ({ pageId, blockId }) => {
  const ctx = useContext(editorContext);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState(false);

  const handleCancel = useCallback(() => {
    if (ctx === undefined) return;
    ctx.editor.replaceBlocks(ctx.editor.document, ctx.resetValue);
    ctx.editor.blur();
  }, [ctx]);

  const handleSave = useCallback(async () => {
    if (ctx === undefined) return;

    setSaving(true);
    setMessage(undefined);
    setError(false);
    try {
      if (pageId !== "home" || blockId !== "intro") {
        throw new Error(
          `Unsupported website content block: ${pageId}/${blockId}`,
        );
      }
      const content = ctx.editor.blocksToFullHTML(ctx.editor.document);
      const record = await getHomepageIntro();
      await db.collection("textBlocks").update(record.id, { content });
      ctx.setResetValue(ctx.editor.document);
      setMessage("Homepage content published.");
    } catch (saveError) {
      setError(true);
      setMessage(
        saveError instanceof Error
          ? saveError.message
          : "Could not save homepage content.",
      );
    } finally {
      setSaving(false);
    }
  }, [blockId, ctx, pageId]);

  if (ctx === undefined) return <></>;

  return (
    <div
      style={{
        justifyContent: "flex-end",
        padding: "1rem",
        gap: "1rem",
      }}
      className={styles.controls}
    >
      <Button
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleCancel}
      >
        Cancel
      </Button>
      <Button
        variant="contained"
        disabled={saving}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => void handleSave()}
      >
        {saving ? "Saving…" : "Publish"}
      </Button>
      <Snackbar
        open={Boolean(message)}
        autoHideDuration={5000}
        onClose={() => setMessage(undefined)}
      >
        <Alert
          severity={error ? "error" : "success"}
          onClose={() => setMessage(undefined)}
        >
          {message}
        </Alert>
      </Snackbar>
    </div>
  );
};

export default Controls;
