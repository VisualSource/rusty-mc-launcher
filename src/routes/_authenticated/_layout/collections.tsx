import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ask } from "@tauri-apps/plugin-dialog";
import { cn } from "cn";
import { Plus } from "lucide-react";
import { Suspense, useState } from "react";
import { Loading } from "@/components/Loading";
import {
	readHomeLayout,
	toggleCollectionOnHome,
} from "@/components/library/dynamic/EditConsts";
import { ProfileCard } from "@/components/library/ProfileCard";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import useCategories, { categoriesQueryOptions } from "@/hooks/useCategories";
import { useCategoriesMutation } from "@/hooks/useCategoriesMutation";
import useCategoryGroup from "@/hooks/useCategoryGroup";
import { queryClient } from "@/lib/api/queryClient";
import { FAVORITES_GUID, UNCATEGORIZEDP_GUID } from "@/lib/models/categories";

export const Route = createFileRoute("/_authenticated/_layout/collections")({
	component: Collections,
	loader: (opts) =>
		opts.context.queryClient.ensureQueryData(categoriesQueryOptions),
	pendingComponent: Loading,
});

const BUILT_IN = [FAVORITES_GUID, UNCATEGORIZEDP_GUID];

const CollectionProfiles: React.FC<{ id: string }> = ({ id }) => {
	const profiles = useCategoryGroup(id);
	if (!profiles.length) {
		return (
			<p className="text-muted-foreground bg-card rounded-xl border border-dashed p-8 text-center text-sm">
				No profiles here yet. Add one from a profile's Settings tab.
			</p>
		);
	}
	return (
		<div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3.5">
			{profiles.map((profile) => (
				<ProfileCard key={profile.id} profile={profile} />
			))}
		</div>
	);
};

const CollectionCount: React.FC<{ id: string }> = ({ id }) => (
	<span className="text-muted-foreground font-mono text-xs">
		{useCategoryGroup(id).length}
	</span>
);

const RenameDialog: React.FC<{
	id: string;
	name: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}> = ({ id, name, open, onOpenChange }) => {
	const mutation = useCategoriesMutation();
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<form
					className="flex flex-col gap-4"
					onSubmit={async (ev) => {
						ev.preventDefault();
						const next = new FormData(ev.currentTarget).get("name");
						await mutation.mutateAsync({
							type: "PATCH",
							data: { id, name: next },
						});
						onOpenChange(false);
					}}
				>
					<DialogHeader>
						<DialogTitle>Rename collection</DialogTitle>
					</DialogHeader>
					<div className="flex flex-col gap-1.5">
						<Label htmlFor="collection-name">Name</Label>
						<Input
							id="collection-name"
							name="name"
							defaultValue={name}
							autoComplete="off"
							required
							minLength={1}
						/>
					</div>
					<DialogFooter>
						<Button type="submit" disabled={mutation.isPending}>
							Save
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};

function Collections() {
	const categories = useCategories();
	const mutation = useCategoriesMutation();
	const [selectedId, setSelectedId] = useState<string | null>(null);
	const [renaming, setRenaming] = useState(false);
	const { data: homeLayout = [] } = useQuery({
		queryKey: ["HOME_LAYOUT"],
		queryFn: readHomeLayout,
	});

	const selected =
		categories.find((c) => c.metadata === selectedId) ?? categories[0];
	const id = selected?.metadata ?? "";
	const builtIn = BUILT_IN.includes(id);
	const pinned = homeLayout.some(
		(c) => c.type === "collection-display" && c.params.id === id,
	);

	return (
		<div className="flex min-h-full flex-wrap">
			<section
				aria-label="Collections"
				className="flex max-w-xs flex-[1_1_260px] flex-col gap-3.5 border-r px-5 pt-4 pb-8"
			>
				<h1 className="text-2xl font-semibold">Collections</h1>
				<form
					className="flex gap-2"
					onSubmit={async (ev) => {
						ev.preventDefault();
						const form = ev.currentTarget;
						const name = new FormData(form).get("name");
						await mutation.mutateAsync({ type: "POST", data: { name } });
						form.reset();
					}}
				>
					<Input
						name="name"
						aria-label="New collection name"
						placeholder="New collection"
						autoComplete="off"
						required
						minLength={1}
						className="h-9"
					/>
					<Button
						type="submit"
						size="icon-lg"
						aria-label="Create collection"
						disabled={mutation.isPending}
					>
						<Plus />
					</Button>
				</form>
				<ul className="flex flex-col gap-0.5">
					{categories.map((cat) => (
						<li key={cat.metadata}>
							<button
								type="button"
								onClick={() => setSelectedId(cat.metadata)}
								aria-current={cat.metadata === id}
								className={cn(
									"flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
									cat.metadata === id
										? "bg-accent text-accent-foreground"
										: "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
								)}
							>
								<span className="flex-1 truncate">{cat.value}</span>
								<Suspense fallback={null}>
									<CollectionCount id={cat.metadata ?? ""} />
								</Suspense>
							</button>
						</li>
					))}
				</ul>
			</section>

			{selected ? (
				<section className="flex min-w-0 flex-[999_1_480px] flex-col gap-5 px-8 pt-4 pb-10">
					<header className="flex flex-wrap items-center gap-2.5">
						<h2 className="flex-1 truncate text-2xl font-semibold">
							{selected.value}
						</h2>
						<Label className="text-muted-foreground flex items-center gap-2 text-sm font-normal">
							<Checkbox
								checked={pinned}
								onCheckedChange={() => {
									toggleCollectionOnHome(id);
									queryClient.invalidateQueries({ queryKey: ["HOME_LAYOUT"] });
								}}
							/>
							Show on home
						</Label>
						{builtIn ? null : (
							<>
								<Button variant="outline" onClick={() => setRenaming(true)}>
									Rename
								</Button>
								<Button
									variant="destructive"
									disabled={mutation.isPending}
									onClick={async () => {
										if (
											!(await ask(`Delete ${selected.value}?`, {
												title: "Delete collection",
												kind: "warning",
											}))
										)
											return;
										await mutation.mutateAsync({
											type: "DELETE",
											data: { id },
										});
										if (pinned) {
											toggleCollectionOnHome(id);
											queryClient.invalidateQueries({
												queryKey: ["HOME_LAYOUT"],
											});
										}
										setSelectedId(null);
									}}
								>
									Delete
								</Button>
								<RenameDialog
									key={id}
									id={id}
									name={selected.value ?? ""}
									open={renaming}
									onOpenChange={setRenaming}
								/>
							</>
						)}
					</header>
					<Suspense fallback={<Loading />}>
						<CollectionProfiles id={id} />
					</Suspense>
				</section>
			) : null}
		</div>
	);
}
