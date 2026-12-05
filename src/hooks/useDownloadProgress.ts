import { useSyncExternalStore } from "react";
import DownloadManager, {
	DOWNLOAD_MANAGER_EVENT_PROGRESS,
} from "@/lib/system/downloadManager";

function progressSubscription(callback: () => void) {
	DownloadManager.addEventListener(DOWNLOAD_MANAGER_EVENT_PROGRESS, callback);
	return () => {
		DownloadManager.removeEventListener(
			DOWNLOAD_MANAGER_EVENT_PROGRESS,
			callback,
		);
	};
}

export const useDownloadProgress = () => {
	const progress = useSyncExternalStore(progressSubscription, () =>
		DownloadManager.getProgressSnapshot(),
	);
	if (!progress) return progress;
	const percent = progress.max
		? Math.floor(100 * (progress.amount / progress.max))
		: 0;
	return { ...progress, percent };
};
