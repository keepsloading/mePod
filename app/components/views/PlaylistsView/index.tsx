import { useCallback, useMemo } from "react";

import AuthPrompt from "@/components/AuthPrompt";
import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useSettings } from "@/hooks";
import * as Utils from "@/utils";
import { useFetchPlaylists } from "@/hooks/utils/useDataFetcher";

interface Props {
  playlists?: MediaApi.Playlist[];
  inLibrary?: boolean;
}

const PlaylistsViewComponent = ({ playlists, inLibrary = true }: Props) => {
  const { isAuthorized, isOffline } = useSettings();
  const { nowPlayingItem } = useAudioPlayer();
  const {
    data: fetchedPlaylists,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading: isQueryLoading,
  } = useFetchPlaylists({
    lazy: !!playlists,
  });

  const options: SelectableListOption[] = useMemo(() => {
    const data =
      playlists ?? fetchedPlaylists?.pages.flatMap((page) => page?.data ?? []);

    return (
      data?.map((playlist) => ({
        type: "view",
        label: playlist.name,
        sublabel: playlist.description || `By ${playlist.curatorName}`,
        imageUrl: Utils.getArtwork(100, playlist.artwork?.url),
        viewId: "playlist",
        headerTitle: playlist.name,
        isPlaying: Boolean(
          nowPlayingItem &&
            (nowPlayingItem.playlistName === playlist.name ||
              playlist.songs?.some((s) => s.id === nowPlayingItem.id))
        ),
        props: { id: playlist.id, inLibrary },
      })) ?? []
    );
  }, [fetchedPlaylists?.pages, inLibrary, nowPlayingItem, playlists]);

  const isLoading = !options.length && isQueryLoading;

  const handleNearEndOfList = useCallback(() => {
    if (!playlists && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, playlists]);

  const needsAuth = inLibrary && (!isAuthorized || isOffline);

  return (
    <SelectableListView
      viewId="playlists"
      options={needsAuth ? [] : options}
      loading={!needsAuth && isLoading}
      loadingNextItems={!playlists && isFetchingNextPage}
      onNearEndOfList={handleNearEndOfList}
      emptyMessage="No saved playlists"
      emptyContent={
        needsAuth ? (
          <AuthPrompt message="Sign in with Google to view your playlists" />
        ) : undefined
      }
    />
  );
};

export const PlaylistsView = Object.assign(PlaylistsViewComponent, {
  viewConfig: defineView({
    component: PlaylistsViewComponent,
    type: "full",
    title: "Playlists",
    preview: SplitScreenPreview.Music,
  }),
});
