import { useSuspenseQuery } from "@tanstack/react-query";
import {
	createLazyFileRoute,
	ErrorComponent,
	useRouter,
} from "@tanstack/react-router";
import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";
import {
	AlertTriangle,
	ArrowLeft,
	Bug,
	Code,
	DollarSign,
	FileImage,
	Globe,
	Heart,
	HeartOff,
	MessageCircle,
	Plus,
} from "lucide-react";
import { Suspense } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import SelectProfile from "@/components/dialog/ProfileSelection";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/settings/SettingRow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Gallery } from "@/components/workshop/Gallery";
import { Team } from "@/components/workshop/Team";
import {
	useIsModrinthAuthed,
	useModrinth,
	useModrinthFollows,
} from "@/hooks/useModrinth";
import { projectQueryOptions } from "@/lib/query/modrinthProjectQuery";
import { install } from "@/lib/system/install";
import {
	toastLoading,
	toastUpdateError,
	toastUpdateSuccess,
} from "@/lib/toast";

export const Route = createLazyFileRoute(
	"/_authenticated/workshop/project/$id",
)({
	component: Project,
	errorComponent: (error) => <ErrorComponent error={error} />,
	notFoundComponent: () => (
		<div className="flex h-full w-full items-center justify-center p-2 text-2xl">
			<div className="inline-block px-2">
				<AlertTriangle />
			</div>
			<span>Not Found</span>
		</div>
	),
	pendingComponent: Loading,
});

const linkClass =
	"bg-secondary hover:bg-secondary/70 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors";

const compact = (n: number) =>
	n.toLocaleString(undefined, {
		notation: "compact",
		maximumFractionDigits: 1,
	});

const Detail: React.FC<{ label: string; children: React.ReactNode }> = ({
	label,
	children,
}) => (
	<div className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
		<span className="text-muted-foreground">{label}</span>
		<span className="truncate text-right font-mono text-xs">{children}</span>
	</div>
);

function Project() {
	const router = useRouter();
	const params = Route.useParams();
	const modrinth = useModrinth();
	const isModrinthAuthed = useIsModrinthAuthed();
	const follows = useModrinthFollows();
	const query = useSuspenseQuery(projectQueryOptions(params.id));
	const project = query.data;
	const following = follows.data?.findIndex((e) => e.id === project.id) !== -1;
	const versions = project.game_versions?.toReversed() ?? [];

	const links = [
		project.source_url && {
			href: project.source_url,
			icon: Code,
			label: "Source",
		},
		project.issues_url && {
			href: project.issues_url,
			icon: Bug,
			label: "Issues",
		},
		project.wiki_url && { href: project.wiki_url, icon: Globe, label: "Wiki" },
		project.discord_url && {
			href: project.discord_url,
			icon: MessageCircle,
			label: "Discord",
		},
		...(project.donation_urls ?? []).map((value) => ({
			href: value.url,
			icon: DollarSign,
			label:
				!value.platform || value.platform === "Other"
					? "Donate"
					: value.platform,
		})),
	].filter((e) => !!e);

	return (
		<div className="flex flex-col gap-6 px-8 pt-4 pb-10">
			<SelectProfile />
			<div>
				<Button variant="ghost" size="sm" onClick={() => router.history.back()}>
					<ArrowLeft /> Back
				</Button>
			</div>

			<header className="flex flex-wrap items-center gap-5">
				<Avatar className="size-20 rounded-2xl after:rounded-2xl">
					<AvatarImage
						className="rounded-2xl"
						src={project.icon_url ?? undefined}
					/>
					<AvatarFallback className="rounded-2xl">
						<FileImage />
					</AvatarFallback>
				</Avatar>
				<div className="flex min-w-60 flex-1 flex-col gap-1.5">
					<h1 className="text-3xl font-semibold tracking-tight">
						{project.title}
					</h1>
					<p className="text-muted-foreground text-sm">{project.description}</p>
					<div className="flex flex-wrap gap-1">
						{project.categories?.map((cat) => (
							<Badge key={cat} variant="secondary" className="capitalize">
								{cat}
							</Badge>
						))}
					</div>
				</div>
				<div className="flex items-center gap-2">
					<Button
						variant="outline"
						disabled={!isModrinthAuthed}
						onClick={async () => {
							const toastId = toastLoading({
								title: "Updating",
							});
							try {
								if (following) {
									await modrinth.unfollowProject(project.id);
								} else {
									await modrinth.followProject(project.id);
								}

								toastUpdateSuccess(toastId, {
									title: following
										? `Unfollowed project: ${project.title}`
										: `Followed project: ${project.title}`,
								});
							} catch (error) {
								console.error(error);

								toastUpdateError(toastId, {
									title: "Failed to update project follow",
									error: error as Error,
								});
							}
						}}
					>
						{isModrinthAuthed && following ? (
							<>
								<HeartOff /> Unfollow
							</>
						) : (
							<>
								<Heart /> Follow
							</>
						)}
					</Button>
					<Button size="lg" onClick={() => install(project)}>
						<Plus /> Install
					</Button>
				</div>
			</header>

			{links.length ? (
				<nav aria-label="Project links" className="flex flex-wrap gap-2">
					{links.map(({ href, icon: Icon, label }) => (
						<a
							key={href}
							title={href}
							href={href}
							target="_blank"
							rel="noopener noreferrer"
							className={linkClass}
						>
							<Icon className="size-4" />
							{label}
						</a>
					))}
				</nav>
			) : null}

			{project.gallery?.length ? <Gallery gallery={project.gallery} /> : null}

			<div className="flex flex-wrap items-start gap-8">
				<article className="prose prose-invert max-w-none min-w-0 flex-[999_1_480px]">
					<ReactMarkdown
						components={{
							a: ({ children, href }) => (
								<a target="_blank" rel="noopener noreferrer" href={href}>
									{children}
								</a>
							),
						}}
						rehypePlugins={[rehypeRaw]}
						remarkPlugins={[remarkGfm]}
					>
						{project.body}
					</ReactMarkdown>
				</article>

				<aside className="flex flex-[1_1_260px] flex-col gap-6">
					<Panel title="Details">
						<Detail label="Downloads">{compact(project.downloads)}</Detail>
						<Detail label="Followers">{compact(project.followers)}</Detail>
						<Detail label="Created">
							{formatDistanceToNowStrict(project.published, {
								addSuffix: true,
							})}
						</Detail>
						<Detail label="Updated">
							{formatDistanceToNowStrict(project.updated, { addSuffix: true })}
						</Detail>
						<Detail label="Client">{project.client_side}</Detail>
						<Detail label="Server">{project.server_side}</Detail>
						{project.license ? (
							<Detail label="License">
								{project.license.url ? (
									<a
										target="_blank"
										rel="noopener noreferrer"
										className="text-primary hover:underline"
										href={project.license.url}
									>
										{project.license.name}
									</a>
								) : (
									project.license.name
								)}
							</Detail>
						) : null}
						<Detail label="Project ID">{project.id}</Detail>
					</Panel>

					{project.loaders?.length ? (
						<Panel title="Loaders">
							<div className="flex flex-wrap gap-1 p-3">
								{project.loaders.map((value) => (
									<Badge key={value} variant="secondary" className="capitalize">
										{value}
									</Badge>
								))}
							</div>
						</Panel>
					) : null}

					{versions.length ? (
						<Panel title="Versions">
							<div className="flex flex-wrap gap-1 p-3">
								{versions.slice(0, 8).map((value) => (
									<Badge key={value} variant="outline" className="font-mono">
										{value}
									</Badge>
								))}
							</div>
							{versions.length > 8 ? (
								<details className="px-3 py-2.5">
									<summary className="text-muted-foreground cursor-pointer text-[13px]">
										{versions.length - 8} more
									</summary>
									<div className="flex flex-wrap gap-1 pt-2">
										{versions.slice(8).map((value) => (
											<Badge
												key={value}
												variant="outline"
												className="font-mono"
											>
												{value}
											</Badge>
										))}
									</div>
								</details>
							) : null}
						</Panel>
					) : null}

					<section className="flex flex-col gap-3">
						<h2 className="text-[15px] font-semibold">Members</h2>
						<Suspense>
							<Team id={project.team} />
						</Suspense>
					</section>
				</aside>
			</div>
		</div>
	);
}
