"use client";

import type { NextPage } from "next";
import MenuBar from "./_components/menuBar";
import TabBar from "./_components/tabBar";

const Manage: NextPage = () => {
  return (
    <MenuBar>
      <TabBar />
      <iframe
        src="/?edit=true"
        style={{
          width: "calc(100vw - 32px)",
          height: "calc(100vh - 176px)",
          border: "none",
        }}
      />
    </MenuBar>
  );
};

export default Manage;
