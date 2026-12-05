import { join } from "@tauri-apps/api/path";
import { openPath } from "@tauri-apps/plugin-opener";
import { getConfig } from "@/lib/models/settings";

/** Open a profile's instance folder in the system file manager. */
export async function openProfileFolder(profileId: string) {
	const setting = await getConfig("path.app");
	if (!setting) return;
	await openPath(await join(setting.value, "profiles", profileId, "/"));
}
