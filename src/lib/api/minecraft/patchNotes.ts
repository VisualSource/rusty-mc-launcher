import { queryOptions } from "@tanstack/react-query";
import { compareDesc } from "date-fns/compareDesc";

export type PatchNoteEntry = {
	title: string;
	version: string;
	type: "snapshot" | "release";
	date: string;
	image: { url: string; title: string };
	shortText: string;
	contentPath: string;
	id: string;
};

export type PatchNote = {
	title: string;
	type: string;
	version: string;
	image: { url: string; title: string };
	body: string;
	id: string;
};

const BASE = "https://launchercontent.mojang.com";

export const patchNoteImage = (entry: Pick<PatchNoteEntry, "image">) =>
	`${BASE}${entry.image.url}`;

/** Every Java Edition patch note, newest first. */
export const patchNotesQuery = queryOptions({
	queryKey: ["MINECRAFT", "PATCH_NOTES"],
	queryFn: async () => {
		const response = await fetch(`${BASE}/v2/javaPatchNotes.json`);
		if (!response.ok) throw new Error("Failed to load patch notes");
		const value = (await response.json()) as { entries: PatchNoteEntry[] };
		return value.entries.toSorted((a, b) => compareDesc(a.date, b.date));
	},
});

export const patchNoteQuery = (contentPath: string | undefined) =>
	queryOptions({
		enabled: !!contentPath,
		queryKey: ["MINECRAFT_PATCH_NODES", contentPath],
		queryFn: async () => {
			const response = await fetch(`${BASE}/v2/${contentPath}`);
			if (!response.ok) throw new Error("Failed to load patch note");
			return (await response.json()) as PatchNote;
		},
	});
