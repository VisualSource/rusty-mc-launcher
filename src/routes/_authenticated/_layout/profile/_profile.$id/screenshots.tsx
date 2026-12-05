import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, ErrorComponent } from "@tanstack/react-router";
import { convertFileSrc } from "@tauri-apps/api/core";
import { join } from "@tauri-apps/api/path";
import { exists, readDir } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { memo } from "react";
import { Loading } from "@/components/Loading";
import { getConfig } from "@/lib/models/settings";

const profileScreenshotsQueryOptions = (id: string) =>
	queryOptions({
		queryKey: ["PROFILE", id, "SCREENSHOTS"],
		queryFn: async () => {
			const paths = await getConfig("path.app");
			const path = paths?.value;
			if (!path) throw new Error("Missing app directory");
			const screenshot_dir = await join(path, "profiles", id, "screenshots");
			if (!(await exists(screenshot_dir))) return [];
			const entries = await readDir(screenshot_dir);
			const files = await Promise.all(
				entries
					.filter((item) => item.isFile)
					.map(async (item) => {
						const file = await join(screenshot_dir, item.name);
						return { name: item.name, path: file, src: convertFileSrc(file) };
					}),
			);
			// Minecraft names screenshots by timestamp, so name order is date order.
			return files.toSorted((a, b) => b.name.localeCompare(a.name));
		},
	});

const MemoedScreenshots = memo(Screenshots);

export const Route = createFileRoute(
	"/_authenticated/_layout/profile/_profile/$id/screenshots",
)({
	component: MemoedScreenshots,
	errorComponent: (error) => <ErrorComponent error={error} />,
	pendingComponent: Loading,
	loader: (opts) =>
		opts.context.queryClient.ensureQueryData(
			profileScreenshotsQueryOptions(opts.params.id),
		),
});

function Screenshots() {
	const params = Route.useParams();
	const { data } = useSuspenseQuery(profileScreenshotsQueryOptions(params.id));

	if (!data.length) {
		return (
			<p className="text-muted-foreground py-16 text-center text-sm">
				No screenshots yet. Press F2 in game to take one.
			</p>
		);
	}

	return (
		<ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3.5">
			{data.map((shot) => (
				<li key={shot.path}>
					<button
						type="button"
						title="Show in folder"
						onClick={() => revealItemInDir(shot.path)}
						className="group flex w-full flex-col gap-1.5 text-left"
					>
						<img
							src={shot.src}
							alt={shot.name}
							loading="lazy"
							className="bg-card aspect-video w-full rounded-xl border object-cover transition-opacity group-hover:opacity-85"
						/>
						<span className="text-muted-foreground truncate font-mono text-xs">
							{shot.name}
						</span>
					</button>
				</li>
			))}
		</ul>
	);
}
