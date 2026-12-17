import { useMemo } from "react";

import { SelectableListOption } from "@/components/SelectableList";
import { useSettings, useYoutubeMusic } from "@/hooks";

const useSignInOptions = (): SelectableListOption[] | null => {
  const { isAuthorized, isOffline } = useSettings();
  const { isAuthChecked, signIn: signInWithYoutube } = useYoutubeMusic();

  return useMemo(() => {
    if (!isAuthChecked || isAuthorized || isOffline) return null;

    return [
      {
        type: "action",
        label: "YouTube Music",
        onSelect: () => void signInWithYoutube(),
      },
    ];
  }, [isAuthChecked, isAuthorized, isOffline, signInWithYoutube]);
};

export default useSignInOptions;
