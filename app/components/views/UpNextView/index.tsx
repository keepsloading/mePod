import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useMediaOptions } from "@/hooks/utils/useMediaOptions";
import * as Utils from "@/utils";

const UpNextViewComponent = () => {
  const { queue, queuePosition, play } = useAudioPlayer();
  const { hideView } = useViewContext();
  const { getSongOptions } = useMediaOptions();

  const options: SelectableListOption[] = useMemo(
    () =>
      queue.map((song, index) => {
        const queueOptions: MediaApi.QueueOptions = {
          songs: queue,
          startPosition: index,
        };
        return {
          type: "action",
          label: song.name,
          sublabel:
            [song.artistName, song.albumName].filter(Boolean).join(" • ") ||
            "YouTube Music",
          imageUrl: Utils.getArtwork(50, song.artwork?.url),
          isSelected: index === queuePosition,
          onSelect: () => {
            void play(queueOptions).then(() => hideView());
          },
          longPressOptions: getSongOptions(song, queueOptions),
        };
      }),
    [getSongOptions, hideView, play, queue, queuePosition]
  );

  return (
    <SelectableListView
      viewId="upNext"
      options={options}
      emptyMessage="No tracks in Up Next"
    />
  );
};

export const UpNextView = Object.assign(UpNextViewComponent, {
  viewConfig: defineView({
    component: UpNextViewComponent,
    type: "full",
    title: "Up Next",
    preview: SplitScreenPreview.NowPlaying,
  }),
});
