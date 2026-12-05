import { getProjectVersions } from "@lib/api/modrinth/sdk.gen";
import { uninstallContentByFilename } from "@lib/api/plugins/content";
import type { ContentType } from "@lib/models/download_queue";
import type { UseQueryResult } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ask } from "@tauri-apps/plugin-dialog";
import { AlertTriangle, LoaderCircle } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Project } from "@/lib/api/modrinth/types.gen";
import { queryClient } from "@/lib/api/queryClient";
import type { ContentItem } from "@/lib/models/content";
import type { Profile } from "@/lib/models/profiles";
import { install_known } from "@/lib/system/install";
import {
	toastLoading,
	toastUpdateError,
	toastUpdateInfo,
	toastUpdateSuccess,
} from "@/lib/toast";
import { ContentListItem } from "./ContentListItem";

async function uninstall(
	filename: string,
	type: keyof typeof ContentType,
	profile: string,
) {
	const toastId = toastLoading({ title: "Removing content" });
	try {
		if (!filename) throw new Error("Missing file name");
		await uninstallContentByFilename(type, profile, filename);
		await queryClient.invalidateQueries({
			queryKey: ["WORKSHOP_CONTENT", type, profile],
		});

		toastUpdateSuccess(toastId, { title: "Removed content" });
	} catch (error) {
		console.error(error);

		toastUpdateError(toastId, {
			title: "Removal failed",
			description: "Failed to remove content",
			error: error as Error,
		});
	}
}

const checkForUpdate = async (
	profile: Profile,
	project: Project | null,
	item: ContentItem,
) => {
	if (!project) return;
	const toastId = toastLoading({
		title: "Checking for update.",
	});
	try {
		const { data, error, response } = await getProjectVersions({
			path: {
				"id|slug": project.id,
			},
			query: {
				game_versions: `["${profile.version}"]`,
				loaders:
					profile.loader !== "vanilla" ? `["${profile.loader}"]` : undefined,
			},
		});
		if (error) throw error;
		if (!data || !response.ok)
			throw new Error("Failed to load project versions", { cause: response });

		const version = data.at(0);
		const currentInstalledVersion = item.version;

		if (!version?.version_number?.length) {
			throw new Error("No latest version could be found");
		}
		if (version.version_number !== currentInstalledVersion) {
			const doUpdate = await ask(
				`Would you like to update ${project.title} to version "${version.version_number}" currently installed is "${item.version}"`,
				{
					title: "Update Avaliable",
					cancelLabel: "No",
					okLabel: "Update",
					kind: "info",
				},
			);

			if (doUpdate) {
				toastUpdateInfo(toastId, {
					title: "Installing new version",
				});
				await install_known(
					version,
					{
						title: project.title ?? "Unknown content name",
						type: project.project_type,
						icon: project?.icon_url,
					},
					profile,
				);
			}
			return;
		}

		toastUpdateInfo(toastId, {
			title: "Updated to latest version.",
			description: `Lastest version for ${project.title} installed.`,
		});
	} catch (error) {
		console.error(error);
		toastUpdateError(toastId, {
			title: "Failed to update content",
			description: (error as Error).message,
			error: error as Error,
		});
	}
};

export const ContentTab: React.FC<{
	profile: Profile;
	isModpack: boolean;
	content_type: keyof typeof ContentType;
	content: UseQueryResult<
		{
			record: ContentItem;
			project: Project | null;
		}[],
		Error
	>;
	filter?: string;
}> = ({ profile, content_type, content, isModpack, filter = "" }) => {
	const [showUninstall, setShowUninstall] = useState<null | number>(null);
	const { error, isError, isLoading } = content;
	const query = filter.trim().toLowerCase();
	const data = query
		? content.data?.filter((item) =>
				(item.project?.title ?? item.record.file_name)
					.toLowerCase()
					.includes(query),
			)
		: content.data;
	const container = useRef<HTMLDivElement>(null);

	const updateCheck = useCallback(
		(record: ContentItem, project: Project | null) =>
			checkForUpdate(profile, project, record),
		[profile],
	);

	// biome-ignore lint/nursery/useReactCompiler: TanStack Virtual is incompatible; the compiler skips this component on its own
	const rowVirtualizer = useVirtualizer({
		count: data?.length ?? 0,
		getScrollElement: () => container.current,
		estimateSize: () => 57,
	});

	return (
		<>
			<AlertDialog
				open={showUninstall !== null}
				onOpenChange={() => setShowUninstall(null)}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Remove this content?</AlertDialogTitle>
						<AlertDialogDescription>
							The file is deleted and can't be restored. Other content that
							depends on it may stop working.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Cancel</AlertDialogCancel>
						<AlertDialogAction
							variant="destructive"
							onClick={() => {
								if (showUninstall === null) return;
								const item = data?.at(showUninstall);
								if (!item) return;

								const filename = item.record.file_name;
								uninstall(filename, content_type, profile.id);
							}}
						>
							Remove
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
			<div className="bg-card flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border">
				<div className="text-muted-foreground grid grid-cols-[40px_minmax(0,1fr)_88px] gap-3.5 border-b px-4 py-2.5 text-[11px] tracking-wider uppercase">
					<span />
					<span>Name</span>
					<span />
				</div>
			<div ref={container} className="scrollbar min-h-0 flex-1 overflow-y-auto">
				{isLoading ? (
					<div className="text-muted-foreground flex h-40 items-center justify-center gap-2 text-sm">
						<LoaderCircle className="size-4 animate-spin" />
						Loading content
					</div>
				) : isError ? (
					<div className="flex h-40 flex-col items-center justify-center gap-2 text-sm">
						<AlertTriangle className="text-destructive" />
						<span>Couldn't load content</span>
						<code className="text-destructive text-xs">{error.message}</code>
					</div>
				) : data?.length ? (
					<div
						className="relative w-full"
						style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
					>
						{rowVirtualizer.getVirtualItems().map((virtualItem) => (
							<ContentListItem
								isModpack={isModpack}
								uninstall={setShowUninstall}
								key={virtualItem.key}
								data={data[virtualItem.index]}
								item={virtualItem}
								checkForUpdate={updateCheck}
							/>
						))}
					</div>
				) : (
					<div className="text-muted-foreground flex h-40 items-center justify-center text-sm">
						{query ? `Nothing matches “${filter}”.` : "No content installed yet."}
					</div>
				)}
			</div>
			</div>
		</>
	);
};
