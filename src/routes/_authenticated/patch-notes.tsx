import { createFileRoute } from "@tanstack/react-router";

type PatchNotesSearch = { id?: string; source?: "minecraft" | "launcher" };

export const Route = createFileRoute("/_authenticated/patch-notes")({
	validateSearch: (search: Record<string, unknown>): PatchNotesSearch => ({
		id: typeof search.id === "string" ? search.id : undefined,
		source: search.source === "launcher" ? "launcher" : undefined,
	}),
});
