import CollectionManager, {
  type ManagedField,
} from "../_components/CollectionManager";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import { Alert, Stack, Typography } from "@mui/material";

const fields: ManagedField[] = [
  {
    name: "id",
    label: "Setting key",
    type: "text",
    required: true,
    readOnlyOnEdit: true,
  },
  {
    name: "content",
    label: "Value (valid JSON)",
    type: "json",
  },
];

const WebsiteDataManagement = () => (
  <MenuBar>
    <TabBar />
    <Stack spacing={2}>
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        Website data
      </Typography>
      <Alert severity="info">
        These settings are read directly by the public website. Values must be
        valid JSON; strings need quotation marks, and lists use square brackets.
        The homepage introduction is edited in the Homepage section.
      </Alert>
      <CollectionManager
        title="Website data"
        collection="confluenceMeta"
        fields={fields}
        sort="+id"
        singular="Setting"
        allowDelete={false}
      />
    </Stack>
  </MenuBar>
);

export default WebsiteDataManagement;
