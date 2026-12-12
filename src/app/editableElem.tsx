import grabText from "@/grabText";
import Editor from "./editor";
import { Button } from "@mui/material";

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
      >
        <Editor
          initialHTML={block.content}
          options={{ defaultStyles: false }}
        />
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            padding: "1rem",
            gap: "1rem",
          }}
        >
          <Button>Cancel</Button>
          <Button variant="contained">Submit</Button>
        </div>
      </div>
    );
  } else {
    return <div dangerouslySetInnerHTML={{ __html: block.content }} />;
  }
};

export default EditableElem;
