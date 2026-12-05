import { lazy } from "react";

export const DEFAULT_LAYOUT = [
	{
		id: "CF",
		type: "collection-display",
		params: { id: "aa0470a6-89e9-4404-a71c-008ee2025e72" },
	},
	{ id: "MPN", type: "mojang-patch-notes", params: {} },
	{
		id: "MMR",
		type: "modrinth-workshop",
		params: { content: "modpack", sort: "follows" },
	},
];

export const OPTIONS: Record<
	string,
	{
		id: string;
		title: string;
		Content: React.LazyExoticComponent<
			(props: { params: Record<string, string> }) => React.ReactNode
		>;
		Opts?: React.LazyExoticComponent<
			({ card, updateCard }: OptsProps) => React.ReactNode
		>;
	}
> = {
	"collection-display": {
		id: "collection-display",
		title: "Collection: Display",
		Opts: lazy(
			() => import("@component/library/dynamic/options/CollectionOptions"),
		),
		Content: lazy(
			() => import("@component/library/dynamic/display/CollectionDisplay"),
		),
	},
	"modrinth-workshop": {
		id: "modrinth-workshop",
		title: "Modrinth: Workshop",
		Opts: lazy(
			() => import("@component/library/dynamic/options/ModrinthOptions"),
		),
		Content: lazy(
			() =>
				import("@component/library/dynamic/display/ModrinthWorkshopDisplay"),
		),
	},
	"mojang-patch-notes": {
		id: "mojang-patch-notes",
		title: "Mojang: Patch Notes",
		Content: lazy(
			() =>
				import("@component/library/dynamic/display/MojangPatchNotesDisplay"),
		),
	},
} as const;

export const STORAGE_KEY = "home-layout" as const;

export type Card = {
	id: string;
	type: keyof typeof OPTIONS;
	params: Record<string, string>;
};

export type OptsProps = {
	card: Card;
	updateCard: (id: string, key: Record<string, unknown>) => void;
	setOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

export function readHomeLayout(): Card[] {
	try {
		const data = localStorage.getItem(STORAGE_KEY);
		return data ? (JSON.parse(data) as Card[]) : (DEFAULT_LAYOUT as Card[]);
	} catch (error) {
		console.error(error);
		return DEFAULT_LAYOUT as Card[];
	}
}

/** Add or remove a collection's card on the home page. Returns the new state. */
export function toggleCollectionOnHome(collectionId: string): boolean {
	const layout = readHomeLayout();
	const pinned = layout.some(
		(c) => c.type === "collection-display" && c.params.id === collectionId,
	);
	const next = pinned
		? layout.filter(
				(c) =>
					!(c.type === "collection-display" && c.params.id === collectionId),
			)
		: [
				{
					id: crypto.randomUUID(),
					type: "collection-display",
					params: { id: collectionId },
				},
				...layout,
			];
	localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
	return !pinned;
}
