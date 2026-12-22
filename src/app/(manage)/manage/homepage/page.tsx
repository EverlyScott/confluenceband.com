import EditableElem from "@/app/(root)/_editableElem";
import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import { Alert, Button, Stack, Typography } from "@mui/material";

const HomepageManagement = () => (
  <MenuBar>
    <TabBar />
    <Stack
      direction={{ xs: "column", sm: "row" }}
      sx={{
        justifyContent: "space-between",
        alignItems: { sm: "center" },
        mb: 2,
      }}
    >
      <Typography variant="h5" sx={{ fontWeight: 700 }}>
        Homepage introduction
      </Typography>
      <Button href="/" target="_blank" rel="noreferrer" variant="outlined">
        Preview public homepage
      </Button>
    </Stack>
    <Alert severity="info" sx={{ mb: 2 }}>
      Changes are published immediately. Use the editor controls to save or
      discard your draft.
    </Alert>
    <EditableElem pageId="home" blockId="intro" editable />
  </MenuBar>
);

export default HomepageManagement;
