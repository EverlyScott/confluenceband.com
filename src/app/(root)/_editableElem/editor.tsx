"use client";

import "@blocknote/core/fonts/inter.css";
import { type Block, type BlockNoteEditorOptions } from "@blocknote/core";
import { useCreateBlockNote } from "@blocknote/react";
import { BlockNoteView } from "@blocknote/mantine";
import { useEffect, useState } from "react";
import editorContext from "./editorContext";
import Controls from "./controls";
import "@blocknote/mantine/style.css";
import "./editorStyles.scss";

interface IProps {
  initialHTML?: string;
  options?: Partial<BlockNoteEditorOptions<any, any, any>>;
  pageId: string;
  blockId: string;
}

const Editor: React.FC<IProps> = ({
  initialHTML,
  options,
  pageId,
  blockId,
}) => {
  const [resetValue, setResetValue] = useState<Block[]>([]);

  const editor = useCreateBlockNote(options);

  useEffect(() => {
    if (initialHTML !== undefined) {
      const blocks = editor.tryParseHTMLToBlocks(initialHTML);
      setResetValue(blocks);
      editor.replaceBlocks(editor.document, blocks);
    }
  }, [editor, initialHTML]);

  return (
    <editorContext.Provider value={{ editor, resetValue, setResetValue }}>
      <BlockNoteView editor={editor} />
      <Controls {...{ pageId, blockId }} />
    </editorContext.Provider>
  );
};

export default Editor;
