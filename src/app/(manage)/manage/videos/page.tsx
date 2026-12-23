"use client";

import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import CollectionManager from "../_components/CollectionManager";
import { videoFields } from "../_components/videoFields";

const VideosManagement = () => (
  <MenuBar>
    <TabBar />
    <CollectionManager
      title="Videos"
      singular="Video"
      collection="confluenceVideos"
      fields={videoFields}
      sort="+performance,+performanceOrder"
    />
  </MenuBar>
);

export default VideosManagement;
