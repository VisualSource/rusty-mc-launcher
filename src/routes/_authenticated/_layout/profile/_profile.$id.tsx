import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import {
	createFileRoute,
	ErrorComponent,
	Link,
	Outlet,
} from "@tanstack/react-router";
import { AlertTriangle, FolderOpen } from "lucide-react";
import { memo } from "react";
import { Loading } from "@/components/Loading";
import { lastPlayedLabel } from "@/components/library/ProfileCard";
import { ProfileIcon } from "@/components/shell/ProfileIcon";
import { Button } from "@/components/ui/button";
import PlayButton from "@/components/ui/play";
import { KEY_PROFILE } from "@/hooks/keys";
import { query } from "@/lib/api/plugins/query";
import { Profile } from "@/lib/models/profiles";
import { openProfileFolder } from "@/lib/profile/openProfileFolder";

export const profileQueryOptions = (id: string) =>
	queryOptions({
		queryKey: [KEY_PROFILE, id],
		queryFn: async () => {
			const result =
				await query`SELECT * FROM profiles WHERE id = ${id} LIMIT 1;`
					.as(Profile)
					.get();
			if (!result) throw new Error("No Profile found");
			return result;
		},
	});

export const Route = createFileRoute(
	"/_authenticated/_layout/profile/_profile/$id",
)({
	component: memo(ProfilePage),
	loader: (opts) =>
		opts.context.queryClient.ensureQueryData(
			profileQueryOptions(opts.params.id),
		),
	pendingComponent: () => <Loading />,
	notFoundComponent: () => (
		<div className="flex h-full w-full items-center justify-center p-2 text-2xl">
			<div className="inline-block px-2">
				<AlertTriangle />
			</div>
			<span>Not Found</span>
		</div>
	),
	errorComponent: (error) => <ErrorComponent error={error} />,
});

const TABS = [
	{ to: "/profile/$id", label: "Content", exact: true },
	{ to: "/profile/$id/screenshots", label: "Screenshots" },
	{ to: "/profile/$id/edit", label: "Settings" },
] as const;

function ProfilePage() {
	const params = Route.useParams();
	const { data } = useSuspenseQuery(profileQueryOptions(params.id));

	return (
		<div className="flex h-full min-h-0 flex-col">
			<header className="flex flex-wrap items-center gap-5 px-8 pt-4">
				<ProfileIcon
					name={data.name}
					icon={data.icon}
					className="size-18 rounded-2xl text-3xl after:rounded-2xl"
				/>
				<div className="flex min-w-0 flex-[1_1_300px] flex-col gap-1.5">
					<Link
						to="/"
						className="text-muted-foreground hover:text-foreground text-xs"
					>
						Library /
					</Link>
					<h1 className="truncate text-2xl font-semibold">{data.name}</h1>
					<div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 font-mono text-[13px]">
						<span className="capitalize">
							{data.loader}
							{data.loader_version ? ` ${data.loader_version}` : ""}
						</span>
						<span>Minecraft {data.version}</span>
						<span>{lastPlayedLabel(data.last_played)}</span>
					</div>
				</div>
				<div className="flex gap-2.5">
					<Button
						variant="outline"
						size="icon-lg"
						className="size-11"
						aria-label="Open profile folder"
						onClick={() => openProfileFolder(data.id)}
					>
						<FolderOpen className="size-4.5" />
					</Button>
					<PlayButton
						className="h-11 px-8 text-[15px]"
						profile={{ id: data.id, state: data.state }}
					/>
				</div>
			</header>

			<nav
				aria-label="Profile sections"
				className="mt-6 flex gap-1 border-b px-8"
			>
				{TABS.map((tab) => (
					<Link
						key={tab.to}
						to={tab.to}
						params={params}
						activeOptions={{ exact: "exact" in tab }}
						className="text-muted-foreground hover:text-foreground -mb-px border-b-2 border-transparent px-3.5 py-3 text-sm transition-colors"
						activeProps={{
							className: "border-primary! text-foreground font-medium",
						}}
					>
						{tab.label}
					</Link>
				))}
			</nav>

			<div className="scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto px-8 pt-5 pb-8">
				<Outlet />
			</div>
		</div>
	);
}
