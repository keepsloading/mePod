import { useCallback, useMemo } from "react";

import AuthPrompt from "@/components/AuthPrompt";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useSettings } from "@/hooks";
import * as Utils from "@/utils";
import { useFetchAlbums } from "@/hooks/utils/useDataFetcher";

interface Props {
  albums?: MediaApi.Album[];
  inLibrary?: boolean;
}

const AlbumsViewComponent = ({ albums, inLibrary = true }: Props) => {
  const { isAuthorized, isOffline } = useSettings();
  const { nowPlayingItem } = useAudioPlayer();

  const {
    data: fetchedAlbums,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
  } = useFetchAlbums({
    lazy: !!albums,
  });

  const options: SelectableListOption[] = useMemo(() => {
    const data =
      albums ?? fetchedAlbums?.pages.flatMap((page) => page?.data ?? []);

    return (
      data?.map((album) => ({
        type: "view",
        headerTitle: album.name,
        label: album.name,
        subLabel: album.artistName,
        image: { url: Utils.getArtwork(300, album.artwork?.url) ?? "" },
        viewId: "album",
        isPlaying: Boolean(
          nowPlayingItem &&
            (nowPlayingItem.albumName === album.name ||
              album.songs?.some((s) => s.id === nowPlayingItem.id))
        ),
        props: { id: album.id ?? "", inLibrary },
      })) ?? []
    );
  }, [albums, fetchedAlbums, inLibrary, nowPlayingItem]);

  const handleNearEndOfList = useCallback(() => {
    if (!albums && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [albums, fetchNextPage, hasNextPage, isFetchingNextPage]);

  const needsAuth = inLibrary && (!isAuthorized || isOffline);

  return (
    <SelectableListView
      viewId="albums"
      options={needsAuth ? [] : options}
      loading={!needsAuth && isLoading}
      loadingNextItems={!albums && isFetchingNextPage}
      onNearEndOfList={handleNearEndOfList}
      emptyMessage="No albums"
      emptyContent={
        needsAuth ? (
          <AuthPrompt message="Sign in with Google to view your saved albums" />
        ) : undefined
      }
    />
  );
};

export const AlbumsView = Object.assign(AlbumsViewComponent, {
  viewConfig: defineView({
    component: AlbumsViewComponent,
    type: "full",
    title: "Albums",
    preview: SplitScreenPreview.Music,
  }),
});
