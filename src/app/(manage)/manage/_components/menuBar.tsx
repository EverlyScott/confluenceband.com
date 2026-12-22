"use client";

import { UserButton } from "@clerk/nextjs";
import {
  AppBar,
  Container,
  IconButton,
  Link,
  Toolbar,
  Typography,
} from "@mui/material";
import Home from "@mui/icons-material/Home";

const MenuBar: React.FC<React.PropsWithChildren> = ({ children }) => (
  <>
    <AppBar position="static" color="transparent" elevation={0}>
      <Toolbar
        sx={{
          borderBottom: 1,
          borderColor: "divider",
          minHeight: { xs: 56, sm: 64 },
        }}
      >
        <IconButton component="a" href="/" aria-label="Open public website">
          <Home />
        </IconButton>
        <Link
          href="/manage"
          color="inherit"
          underline="none"
          sx={{ flexGrow: 1, ml: 1 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            Confluence management
          </Typography>
        </Link>
        <UserButton />
      </Toolbar>
    </AppBar>
    <Container maxWidth="xl" sx={{ py: { xs: 2, sm: 3 } }}>
      {children}
    </Container>
  </>
);

export default MenuBar;
