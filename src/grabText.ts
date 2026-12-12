import db from "./db";

export default async function grabText(pageId: string, blockId: string) {
  return await db
    .collection("textBlocks")
    .getFirstListItem(`pageId = "${pageId}" && blockId = "${blockId}"`);
}
