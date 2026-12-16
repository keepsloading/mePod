import React, { useMemo, useRef } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import SelectableListView from "@/components/SelectableListView";
import { SplitScreenPreview } from "@/components/previews";
import { defineView } from "@/components/views/defineView";
import { useAudioPlayer, useViewContext } from "@/hooks";
import { useLocalMusic } from "@/hooks/utils/useLocalMusic";

const LocalImportViewComponent = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const playlistFilesInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const {
    localSongs,
    localPlaylists,
    isImporting,
    importLocalFiles,
    importLocalPlaylistFiles,
    importLocalFolders,
    clearLocalSongs,
  } = useLocalMusic();
  const { nowPlayingItem, reset } = useAudioPlayer();
  const { hideView } = useViewContext();

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const imported = await importLocalFiles(files);
    event.target.value = "";
    if (imported.length > 0) {
      hideView("localImport");
    }
  };

  const handlePlaylistFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalPlaylistFiles(files);
    event.target.value = "";
    if (created) {
      hideView("localImport");
    }
  };

  const handleFolderSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalFolders(files);
    event.target.value = "";
    if (created.length > 0) {
      hideView("localImport");
    }
  };

  const options: SelectableListOption[] = useMemo(() => {
    const list: SelectableListOption[] = [
      {
        type: "action",
        label: isImporting ? "Importing audio files..." : "Add Audio Files",
        sublabel: "MP3, M4A, WAV, FLAC, OGG",
        onSelect: () => {
          fileInputRef.current?.click();
        },
      },
      {
        type: "action",
        label: "Import Playlist Folder",
        sublabel: "Bulk import folder(s) as playlists",
        onSelect: () => {
          folderInputRef.current?.click();
        },
      },
      {
        type: "action",
        label: "New Playlist from Files",
        sublabel: "Select multiple songs into a playlist",
        onSelect: () => {
          playlistFilesInputRef.current?.click();
        },
      },
    ];

    if (localSongs.length > 0 || localPlaylists.length > 0) {
      list.push({
        type: "popup",
        label: "Clear Local Library",
        sublabel: `${localSongs.length} ${localSongs.length === 1 ? "track" : "tracks"} stored`,
        title: "Clear Local Library?",
        description: `Remove all ${localSongs.length} local ${localSongs.length === 1 ? "track" : "tracks"} and ${localPlaylists.length} ${localPlaylists.length === 1 ? "playlist" : "playlists"}?`,
        defaultSelectedIndex: 0,
        listOptions: [
          {
            type: "action",
            label: "Cancel",
            onSelect: () => {},
          },
          {
            type: "action",
            label: "Clear",
            onSelect: () => {
              if (nowPlayingItem?.isLocal) {
                reset();
              }
              void clearLocalSongs();
            },
          },
        ],
      });
    }

    return list;
  }, [
    clearLocalSongs,
    isImporting,
    localPlaylists.length,
    localSongs.length,
    nowPlayingItem?.isLocal,
    reset,
  ]);

  return (
    <>
      <input
        ref={fileInputRef}
        id="local-audio-files"
        name="local-audio-files"
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handleFilesSelected}
      />
      <input
        ref={playlistFilesInputRef}
        id="local-playlist-files"
        name="local-playlist-files"
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handlePlaylistFilesSelected}
      />
      <input
        ref={folderInputRef}
        id="local-playlist-folder"
        name="local-playlist-folder"
        type="file"
        multiple
        {...({
          webkitdirectory: "",
          directory: "",
        } as React.InputHTMLAttributes<HTMLInputElement>)}
        style={{ display: "none" }}
        onChange={handleFolderSelected}
      />
      <SelectableListView viewId="localImport" options={options} />
    </>
  );
};

export const LocalImportView = Object.assign(LocalImportViewComponent, {
  viewConfig: defineView({
    component: LocalImportViewComponent,
    type: "full",
    title: "Import",
    preview: SplitScreenPreview.Music,
  }),
});
