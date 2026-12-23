"use client";

import { Tabs, Tab } from "@mui/material";
import { usePathname, useRouter } from "next/navigation";
import { useManageAuth } from "../../pbAuth";

const tabRoutes = [
  { path: "/manage", label: "Overview" },
  { path: "/manage/homepage", label: "Homepage" },
  { path: "/manage/seasons", label: "Seasons" },
  { path: "/manage/performances", label: "Performances" },
  { path: "/manage/videos", label: "Videos" },
  { path: "/manage/members", label: "Members" },
  { path: "/manage/library", label: "Archive setup" },
  { path: "/manage/meta", label: "Website data" },
  { path: "/manage/users", label: "Users", ownerOnly: true },
] as const;

const TabBar: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useManageAuth();
  const routes = tabRoutes.filter(
    (route) => !("ownerOnly" in route) || user?.role === "owner",
  );
  const activeRoute =
    routes.find(
      (route) =>
        pathname === route.path ||
        (route.path !== "/manage" && pathname.startsWith(`${route.path}/`)),
    )?.path ?? false;

  return (
    <Tabs
      value={activeRoute}
      variant="scrollable"
      allowScrollButtonsMobile
      aria-label="Management sections"
      sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}
    >
      {routes.map((route) => (
        <Tab
          key={route.path}
          label={route.label}
          value={route.path}
          onClick={() => router.push(route.path)}
        />
      ))}
    </Tabs>
  );
};

export default TabBar;
