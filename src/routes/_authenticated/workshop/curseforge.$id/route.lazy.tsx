import { useSuspenseQuery } from "@tanstack/react-query";
import { createLazyFileRoute, ErrorComponent } from "@tanstack/react-router";
import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";
import { AlertTriangle, Flame, Image, Plus, User2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import { Loading } from "@/components/Loading";
import { Panel } from "@/components/settings/SettingRow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { projectQueryOptions } from "@/lib/query/curseForgeProjectQuery";

export const Route = createLazyFileRoute(
	"/_authenticated/workshop/curseforge/$id",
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
	const params = Route.useParams();
	const { data } = useSuspenseQuery(projectQueryOptions(params.id));
	const versions = data.versions_list.toReversed();

	return (
		<div className="flex flex-col gap-6 px-8 pt-4 pb-10">
			<header className="flex flex-wrap items-center gap-5">
				<Avatar className="size-20 rounded-2xl after:rounded-2xl">
					<AvatarImage className="rounded-2xl" src={data.thumbnail} />
					<AvatarFallback className="rounded-2xl">
						<Image />
					</AvatarFallback>
				</Avatar>
				<div className="flex min-w-60 flex-1 flex-col gap-1.5">
					<span className="text-muted-foreground flex items-center gap-1.5 text-xs">
						<Flame className="size-3.5" /> CurseForge modpack
					</span>
					<h1 className="text-3xl font-semibold tracking-tight">
						{data.title}
					</h1>
					<div className="flex flex-wrap gap-1">
						{data.categories.map((e) => (
							<Badge key={e} variant="secondary">
								{e}
							</Badge>
						))}
					</div>
				</div>
				<div className="flex items-center gap-2">
					<Button
						variant="outline"
						render={
							<a
								title={data.urls.curseforge}
								rel="noopener noreferrer"
								target="_blank"
								href={data.urls.curseforge}
							/>
						}
						nativeButton={false}
					>
						<Flame /> Open on CurseForge
					</Button>
					<Button size="lg" disabled title="Not supported yet">
						<Plus /> Install
					</Button>
				</div>
			</header>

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
						{data.description}
					</ReactMarkdown>
				</article>

				<aside className="flex flex-[1_1_260px] flex-col gap-6">
					<Panel title="Details">
						<Detail label="Downloads">
							{data.downloads.total.toLocaleString(undefined, {
								notation: "compact",
								maximumFractionDigits: 1,
							})}
						</Detail>
						<Detail label="Created">
							{formatDistanceToNowStrict(data.created_at, { addSuffix: true })}
						</Detail>
						<Detail label="Project ID">{data.id}</Detail>
					</Panel>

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
						<ul className="flex flex-col gap-2.5">
							{data.members.map((e) => (
								<li key={e.id} className="flex items-center gap-2">
									<Avatar>
										<AvatarFallback>
											<User2 />
										</AvatarFallback>
									</Avatar>
									<div>
										<h5 className="line-clamp-1 text-sm font-medium">
											{e.username}
										</h5>
										<p className="text-muted-foreground line-clamp-1 text-xs">
											{e.title}
										</p>
									</div>
								</li>
							))}
						</ul>
					</section>
				</aside>
			</div>
		</div>
	);
}
