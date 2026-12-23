"use client";

import MenuBar from "../_components/menuBar";
import TabBar from "../_components/tabBar";
import CollectionManager from "../_components/CollectionManager";
import {
  videoFields,
  videoRecordId,
  videoRootUrl,
} from "../_components/videoFields";

const VideosManagement = () => (
  <MenuBar>
    <TabBar />
    <CollectionManager
      title="Videos"
      singular="Video"
      collection="confluenceVideos"
      fields={videoFields}
      sort="+performance,+performanceOrder"
      autoFillFields={{ rootUrl: videoRootUrl }}
      createRecordId={videoRecordId}
    />
  </MenuBar>
);

export default VideosManagement;
