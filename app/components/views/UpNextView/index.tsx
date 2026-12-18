import { useEffect, useMemo, useRef } from "react";

import SelectableList, {
  SelectableListOption,
} from "@/components/SelectableList";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useSelectableList } from "@/hooks";
import { useMediaOptions } from "@/hooks/utils/useMediaOptions";
import * as Utils from "@/utils";

const UpNextViewComponent = () => {
  const { queue, queuePosition } = useAudioPlayer();
  const { getSongOptions } = useMediaOptions();

  const options: SelectableListOption[] = useMemo(
    () =>
      queue.map((song, index) => {
        const queueOptions: MediaApi.QueueOptions = {
          songs: queue,
          startPosition: index,
        };
        return {
          type: "song",
          label: song.name,
          sublabel:
            [song.artistName, song.albumName].filter(Boolean).join(" • ") ||
            "YouTube Music",
          imageUrl: Utils.getArtwork(50, song.artwork?.url),
          queueOptions,
          longPressOptions: getSongOptions(song, queueOptions),
        };
      }),
    [getSongOptions, queue]
  );

  const selectedOption =
    queuePosition >= 0 && queuePosition < options.length
      ? options[queuePosition]
      : undefined;

  const { activeIndex, setActiveIndex } = useSelectableList({
    viewId: "upNext",
    options,
    selectedOption,
  });

  const prevQueuePositionRef = useRef(queuePosition);
  useEffect(() => {
    if (prevQueuePositionRef.current !== queuePosition) {
      prevQueuePositionRef.current = queuePosition;
      if (queuePosition >= 0 && queuePosition < options.length) {
        setActiveIndex(queuePosition);
      }
    }
  }, [options.length, queuePosition, setActiveIndex]);

  return (
    <SelectableList
      options={options}
      activeIndex={activeIndex}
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
