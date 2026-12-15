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
  const { play } = useAudioPlayer();
  const { showView } = useViewContext();

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const imported = await importLocalFiles(files);
    event.target.value = "";
    if (imported.length > 0 && localSongs.length === 0) {
      await play({ songs: imported, startPosition: 0 });
      showView("nowPlaying");
    }
  };

  const handlePlaylistFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalPlaylistFiles(files);
    event.target.value = "";
    if (created && localSongs.length === 0) {
      await play({ songs: created.songs, startPosition: 0 });
      showView("nowPlaying");
    }
  };

  const handleFolderSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = event.target.files;
    if (!files?.length) return;
    const created = await importLocalFolders(files);
    event.target.value = "";
    if (created.length > 0 && localSongs.length === 0) {
      await play({ songs: created[0].songs, startPosition: 0 });
      showView("nowPlaying");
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
        type: "action",
        label: "Clear Local Library",
        sublabel: `${localSongs.length} ${localSongs.length === 1 ? "track" : "tracks"} stored`,
        onSelect: () => {
          void clearLocalSongs();
        },
      });
    }

    return list;
  }, [clearLocalSongs, isImporting, localPlaylists.length, localSongs.length]);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handleFilesSelected}
      />
      <input
        ref={playlistFilesInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.flac,.ogg,.opus,.webm"
        multiple
        style={{ display: "none" }}
        onChange={handlePlaylistFilesSelected}
      />
      <input
        ref={folderInputRef}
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
