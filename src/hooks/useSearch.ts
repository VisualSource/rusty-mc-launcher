import searchManager from "@system/searchManager";
import { useSyncExternalStore } from "react";

const callback = (cb: () => void) => {
	searchManager.addEventListener("update", cb);
	return () => {
		searchManager.removeEventListener("update", cb);
	};
};

export const useSearch = () => {
	return useSyncExternalStore(callback, () => searchManager.getSnapshot());
};
