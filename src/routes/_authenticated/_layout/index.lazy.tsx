import { DisplayContainer } from "@component/library/dynamic/DisplayContainer";
import { createLazyFileRoute, Link } from "@tanstack/react-router";
import { FolderOpen, Plus, Search } from "lucide-react";
import { lazy, Suspense, useDeferredValue, useState } from "react";
import { lastPlayedLabel, ProfileCard } from "@/components/library/ProfileCard";
import { Loading } from "@/components/Loading";
import { ProfileIcon } from "@/components/shell/ProfileIcon";
import { Button } from "@/components/ui/button";
import PlayButton from "@/components/ui/play";
import { useProfiles } from "@/hooks/useProfiles";
import type { Profile } from "@/lib/models/profiles";
import { openProfileFolder } from "@/lib/profile/openProfileFolder";

export const Route = createLazyFileRoute("/_authenticated/_layout/")({
	component: Index,
	pendingComponent: Loading,
});

const EditContainer = lazy(
	() => import("@component/library/dynamic/EditContainerLazy"),
);

type Sort = "played" | "name" | "created";
const SORT_LABEL: Record<Sort, string> = {
	played: "Last played",
	name: "Name",
	created: "Newest",
};

const byRecent = (a: Profile, b: Profile) =>
	(b.last_played ?? "").localeCompare(a.last_played ?? "");

const SORTERS: Record<Sort, (a: Profile, b: Profile) => number> = {
	played: byRecent,
	name: (a, b) => a.name.localeCompare(b.name),
	created: (a, b) => b.date_created.localeCompare(a.date_created),
};

const JumpBackIn: React.FC<{ profile: Profile }> = ({ profile }) => (
	<section
		aria-label="Jump back in"
		className="bg-card flex flex-wrap items-center gap-6 rounded-2xl border p-5"
	>
		<ProfileIcon
			name={profile.name}
			icon={profile.icon}
			className="size-24 rounded-xl text-4xl after:rounded-xl"
		/>
		<div className="flex min-w-0 flex-[1_1_320px] flex-col gap-2.5">
			<span className="text-muted-foreground text-xs tracking-wider uppercase">
				Jump back in
			</span>
			<h2 className="truncate text-3xl font-semibold">{profile.name}</h2>
			<div className="text-muted-foreground flex flex-wrap items-center gap-2 font-mono text-xs">
				<span className="bg-secondary rounded-full border px-2 py-0.5 capitalize">
					{profile.loader}
					{profile.loader_version ? ` ${profile.loader_version}` : ""}
				</span>
				<span className="bg-secondary rounded-full border px-2 py-0.5">
					{profile.version}
				</span>
				<span className="px-1">{lastPlayedLabel(profile.last_played)}</span>
			</div>
			<div className="mt-2 flex flex-wrap gap-2.5">
				<PlayButton profile={profile} className="h-11 px-7 text-[15px]" />
				<Button
					variant="secondary"
					className="h-11 px-4"
					render={<Link to="/profile/$id" params={{ id: profile.id }} />}
					nativeButton={false}
				>
					Manage content
				</Button>
				<Button
					variant="ghost"
					className="text-muted-foreground h-11 px-4"
					onClick={() => openProfileFolder(profile.id)}
				>
					<FolderOpen /> Open folder
				</Button>
			</div>
		</div>
	</section>
);

const Profiles: React.FC<{ search: string }> = ({ search }) => {
	const profiles = useProfiles();
	const [sort, setSort] = useState<Sort>("played");
	const query = search.trim().toLowerCase();

	const recent = profiles.filter((p) => p.last_played).toSorted(byRecent)[0];
	const shown = profiles
		.filter(
			(p) =>
				!query ||
				p.name.toLowerCase().includes(query) ||
				p.version.includes(query) ||
				p.loader.includes(query),
		)
		.toSorted(SORTERS[sort]);

	if (!profiles.length) {
		return (
			<section className="bg-card flex flex-col items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
				<h2 className="text-lg font-semibold">No profiles yet</h2>
				<p className="text-muted-foreground max-w-sm text-sm">
					A profile is one Minecraft install: a version, a mod loader and its
					own mods.
				</p>
				<Button
					render={<Link to="/create-profile" />}
					nativeButton={false}
				>
					<Plus /> Create your first profile
				</Button>
			</section>
		);
	}

	return (
		<>
			{recent && !query ? <JumpBackIn profile={recent} /> : null}
			<section className="flex flex-col gap-3.5">
				<div className="flex items-center gap-3">
					<h2 className="flex-1 text-base font-semibold">
						{query ? "Matching profiles" : "All profiles"}{" "}
						<span className="text-muted-foreground font-mono text-sm font-normal">
							{shown.length}
						</span>
					</h2>
					<label className="text-muted-foreground flex items-center gap-2 text-sm">
						Sort
						<select
							value={sort}
							onChange={(ev) => setSort(ev.target.value as Sort)}
							className="bg-card text-foreground h-8 rounded-lg border px-2 text-sm"
						>
							{(Object.keys(SORT_LABEL) as Sort[]).map((key) => (
								<option key={key} value={key}>
									{SORT_LABEL[key]}
								</option>
							))}
						</select>
					</label>
				</div>
				{shown.length ? (
					<div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5">
						{shown.map((profile) => (
							<ProfileCard key={profile.id} profile={profile} />
						))}
					</div>
				) : (
					<p className="text-muted-foreground text-sm">
						No profiles match “{search}”.
					</p>
				)}
			</section>
		</>
	);
};

function Index() {
	const [editMode, setEditMode] = useState(false);
	const [search, setSearch] = useState("");
	const deferredSearch = useDeferredValue(search);

	return (
		<div className="flex flex-col gap-7 px-8 pt-4 pb-10">
			<header className="flex flex-wrap items-center gap-3">
				<h1 className="flex-1 text-2xl font-semibold">Library</h1>
				<label className="bg-card text-muted-foreground focus-within:border-ring flex h-9 w-80 max-w-full items-center gap-2 rounded-lg border px-3">
					<Search className="size-4" />
					<input
						type="search"
						aria-label="Search profiles"
						placeholder="Search profiles"
						value={search}
						onChange={(ev) => setSearch(ev.target.value)}
						className="text-foreground flex-1 bg-transparent text-sm outline-none"
					/>
				</label>
				<Button
					className="h-9"
					render={<Link to="/create-profile" />}
					nativeButton={false}
				>
					<Plus /> New profile
				</Button>
			</header>

			<Suspense fallback={<Loading />}>
				<Profiles search={deferredSearch} />
			</Suspense>

			{editMode ? (
				<Suspense>
					<EditContainer setEditMode={setEditMode} />
				</Suspense>
			) : (
				<DisplayContainer setEditMode={setEditMode} />
			)}
		</div>
	);
}
