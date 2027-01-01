import { uninstallContentByFilename } from "@lib/api/plugins/content";
import { query, sqlValue } from "@lib/api/plugins/query";
import { ask } from "@tauri-apps/plugin-dialog";
import { debounce } from "es-toolkit/function";
import type { UseFormReturn } from "react-hook-form";
import { CATEGORY_KEY, KEY_PROFILE } from "@/hooks/keys";
import { queryClient } from "@/lib/api/queryClient";
import { ContentItem } from "@/lib/models/content";
import { ContentType, QueueItem } from "@/lib/models/download_queue";
import type { Profile } from "@/lib/models/profiles";
import { QueueItemState } from "@/lib/QueueItemState";

export const saveProfileChanges = debounce(
	async (og: Profile, profile: Profile) => {
		let install = false;
		for (const key of Object.keys(og) as Array<keyof Profile>) {
			if (og[key] !== profile[key]) {
				// the installer writes these, the form only has the old value
				// (an empty loader_version counts if version or loader changed too)
				if (
					key === "state" ||
					(key === "loader_version" &&
						!install &&
						!profile[key] &&
						profile.loader !== "vanilla")
				)
					continue;

				if (key === "loader") {
					if (og[key] !== "vanilla" && profile[key] !== "vanilla") {
						const deleteMods = await ask(
							"Changing the loader may cause installed content to not work. Would you like to delete all installed mods?",
							{ title: "Loader Switch", kind: "warning" },
						);
						if (deleteMods) {
							const mods =
								await query`SELECT * FROM profile_content WHERE type = 'Mod' AND profile = ${og.id}`
									.as(ContentItem)
									.all();

							await Promise.allSettled(
								mods.map((e) =>
									uninstallContentByFilename(e.type, og.id, e.file_name),
								),
							);
						}
					}
				}

				if (key === "version" || key === "loader" || key === "loader_version")
					install = true;

				await query`UPDATE profiles SET ${sqlValue(key)} = ${profile[key]} WHERE id = ${og.id}`.run();
			}
		}

		if (install) {
			await QueueItem.insert({
				id: crypto.randomUUID(),
				display: true,
				priority: 1,
				display_name: `Minecraft ${profile.loader} ${profile.version}`,
				icon: profile.icon ?? null,
				profile_id: profile.id,
				content_type: ContentType.Client,
				state: QueueItemState.PENDING,
				created: new Date().toISOString(),
				metadata: {
					version: profile.version,
					loader: profile.loader?.replace(
						/^\w/,
						profile.loader[0].toUpperCase(),
					),
					loader_version: profile.loader_version,
				},
			});
		}

		await queryClient.invalidateQueries({ queryKey: [KEY_PROFILE, og.id] });
		await queryClient.invalidateQueries({ queryKey: [CATEGORY_KEY] });
	},
	500,
);

/** Autosave: persist every form change (debounced). Returns the unsubscribe. */
export function watchProfileForm(
	form: Pick<UseFormReturn<Profile>, "watch" | "getValues">,
	og: Profile,
) {
	// react-hook-form edits a Profile instance in place, so compare with a copy
	const saved = { ...og };
	const sub = form.watch(() => saveProfileChanges(saved, form.getValues()));
	return () => sub.unsubscribe();
}
