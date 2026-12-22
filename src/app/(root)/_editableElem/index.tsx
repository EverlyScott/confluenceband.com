import grabText from "@/lib/grabText";
import Editor from "./editor";
import styles from "./styles.module.scss";

interface IProps {
  pageId: string;
  blockId: string;
  editable: boolean;
}

const EditableElem: React.FC<IProps> = async ({
  pageId,
  blockId,
  editable,
}) => {
  const block = await grabText(pageId, blockId);

  if (editable) {
    return (
      <div
        style={{
          backgroundColor: "rgba(255,255,255,0.1)",
          borderRadius: "10px",
          padding: "1rem",
        }}
        className={styles.editorContainer}
      >
        <Editor
          {...{ pageId, blockId }}
          initialHTML={block.content}
          options={{ defaultStyles: false }}
        />
      </div>
    );
  } else {
    return <div dangerouslySetInnerHTML={{ __html: block.content }} />;
  }
};

export default EditableElem;
