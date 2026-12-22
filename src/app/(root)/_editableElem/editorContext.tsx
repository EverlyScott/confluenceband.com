"use client";

import type { Block, BlockNoteEditor } from "@blocknote/core";
import type React from "react";
import { createContext } from "react";

interface EditorContext {
  editor: BlockNoteEditor;
  resetValue: Block[];
  setResetValue: React.Dispatch<React.SetStateAction<Block[]>>;
}

const editorContext = createContext<EditorContext | undefined>(undefined);

export default editorContext;
