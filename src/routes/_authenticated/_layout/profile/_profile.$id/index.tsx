import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Import, LockOpen, Plus, Search } from "lucide-react";
import { memo, useState } from "react";
import { Loading } from "@/components/Loading";
import { ContentTab } from "@/components/library/content/profile/ContentTab";
import { UpdateModpackCheck } from "@/components/library/content/profile/UpdateModpackCheck";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { KEY_PROFILE } from "@/hooks/keys";
import { query } from "@/lib/api/plugins/query";
import { queryClient } from "@/lib/api/queryClient";
import { fetchProfileContent } from "@/lib/profile/fetchProfileContent";
import { profileImportFile } from "@/lib/profile/profileImportFile";
import { toastError, toastSuccess } from "@/lib/toast";
import { profileQueryOptions } from "../_profile.$id";

const unlockModpack = async (id: string) => {
	try {
		await query`UPDATE profiles SET is_modpack = NULL WHERE id = ${id}`.run();
		await queryClient.invalidateQueries({ queryKey: [KEY_PROFILE, id] });
		toastSuccess({
			title: "Profile unlocked",
			description: "Profile was been unlocked",
		});
	} catch (error) {
		console.error(error);
		toastError({
			title: "Unlock failed",
			description: "Failed to unlock profile",
			error: error as Error,
		});
	}
};

const MemoedProfileContent = memo(ProfileContent);
export const Route = createFileRoute(
	"/_authenticated/_layout/profile/_profile/$id/",
)({
	component: MemoedProfileContent,
	pendingComponent: Loading,
});

const TYPE_LABEL = {
	Mod: "Mods",
	Resourcepack: "Resource packs",
	Shader: "Shaders",
} as const;
type ContentKind = keyof typeof TYPE_LABEL;

function ProfileContent() {
	const params = Route.useParams();
	const profile = useSuspenseQuery(profileQueryOptions(params.id));
	const isModpack = (profile.data.is_modpack?.length ?? 0) > 1;
	const isModded = profile.data.loader !== "vanilla";
	const [selected, setSelected] = useState<ContentKind>(
		isModded ? "Mod" : "Resourcepack",
	);
	const [filter, setFilter] = useState("");
	const content = useQuery({
		enabled: !!profile.data,
		queryKey: ["WORKSHOP_CONTENT", selected, profile.data.id],
		queryFn: () => fetchProfileContent(profile.data.id, selected),
	});
	const kinds = (Object.keys(TYPE_LABEL) as ContentKind[]).filter(
		(kind) => isModded || kind === "Resourcepack",
	);

	return (
		<div className="flex min-h-0 flex-1 flex-col gap-3.5">
			<div className="flex flex-wrap items-center gap-2.5">
				<label className="bg-card text-muted-foreground focus-within:border-ring flex h-9 w-72 max-w-full items-center gap-2 rounded-lg border px-3">
					<Search className="size-4" />
					<input
						type="search"
						value={filter}
						onChange={(ev) => setFilter(ev.target.value)}
						aria-label="Filter installed content"
						placeholder={`Filter ${content.data?.length ?? 0} items`}
						className="text-foreground min-w-0 flex-1 bg-transparent text-sm outline-none"
					/>
				</label>
				<Tabs
					value={selected}
					onValueChange={(e) => setSelected(e as ContentKind)}
				>
					<TabsList>
						{kinds.map((kind) => (
							<TabsTrigger key={kind} value={kind}>
								{TYPE_LABEL[kind]}
								{selected === kind && content.data ? (
									<span className="text-muted-foreground font-mono text-xs">
										{content.data.length}
									</span>
								) : null}
							</TabsTrigger>
						))}
					</TabsList>
				</Tabs>
				<span className="flex-1" />
				<TooltipProvider>
					{isModpack ? (
						<>
							<UpdateModpackCheck profile={profile.data} />
							<AlertDialog>
								<Tooltip>
									<AlertDialogTrigger
										render={
											<TooltipTrigger
												render={<Button variant="outline" size="icon-lg" />}
											/>
										}
									>
										<LockOpen />
									</AlertDialogTrigger>
									<TooltipContent>Unlock modpack</TooltipContent>
								</Tooltip>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle>Unlock modpack?</AlertDialogTitle>
										<AlertDialogDescription>
											Unlocking gives you full control over this pack's
											content, but it will stop receiving modpack updates.
											This can't be undone.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Cancel</AlertDialogCancel>
										<AlertDialogAction
											onClick={() => unlockModpack(profile.data.id)}
										>
											Unlock
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						</>
					) : null}
				</TooltipProvider>
				<Button
					variant="outline"
					className="h-9"
					onClick={() => profileImportFile(profile.data.id, selected)}
				>
					<Import /> Import file
				</Button>
				{isModpack ? null : (
					<Button
						className="h-9"
						render={<Link to="/workshop/search" />}
						nativeButton={false}
					>
						<Plus /> Add content
					</Button>
				)}
			</div>
			<ContentTab
				isModpack={selected === "Mod" && isModpack}
				content_type={selected}
				profile={profile.data}
				content={content}
				filter={filter}
			/>
		</div>
	);
}
