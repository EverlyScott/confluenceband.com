"use client";

import "@blocknote/core/fonts/inter.css";
import type { BlockNoteEditorOptions } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useEffect } from "react";
import "@blocknote/mantine/style.css";
import "@/app/editorStyles.scss";

interface IProps {
  initialHTML?: string;
  options?: Partial<BlockNoteEditorOptions<any, any, any>>;
}

const Editor: React.FC<IProps> = ({ initialHTML, options }) => {
  const editor = useCreateBlockNote(options);

  useEffect(() => {
    if (initialHTML !== undefined) {
      const blocks = editor.tryParseHTMLToBlocks(initialHTML);
      editor.replaceBlocks(editor.document, blocks);
    }
  }, [editor, initialHTML]);

  return <BlockNoteView editor={editor} />;
};

export default Editor;
