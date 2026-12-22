import db from "./db";

export async function getHomepageIntro() {
  return db
    .collection("textBlocks")
    .getFirstListItem('pageId="home" && blockId="intro"');
}

export default async function grabText(pageId: string, blockId: string) {
  if (pageId !== "home" || blockId !== "intro") {
    throw new Error(`Unsupported website content block: ${pageId}/${blockId}`);
  }

  const record = await getHomepageIntro();
  if (typeof record.content !== "string") {
    throw new Error("Homepage introduction content must be text.");
  }

  return { id: record.id, content: record.content };
}
