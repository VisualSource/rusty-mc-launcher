import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import {
	createLazyFileRoute,
	ErrorComponent,
	Link,
	useNavigate,
} from "@tanstack/react-router";
import { getVersion } from "@tauri-apps/api/app";
import { cn } from "cn";
import { format } from "date-fns/format";
import { Suspense, useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import { Loading } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import {
	patchNoteImage,
	patchNoteQuery,
	patchNotesQuery,
} from "@/lib/api/minecraft/patchNotes";

export const Route = createLazyFileRoute("/_authenticated/patch-notes")({
	component: PatchNotesPage,
	pendingComponent: Loading,
	errorComponent: (error) => <ErrorComponent error={error} />,
});

type Filter = "all" | "release" | "snapshot";

const markdownLinks = {
	a: ({ children, href }: React.ComponentProps<"a">) => (
		<a target="_blank" rel="noopener noreferrer" href={href}>
			{children}
		</a>
	),
};

const Segmented = <T extends string>({
	value,
	options,
	onChange,
	label,
}: {
	value: T;
	options: Record<T, string>;
	onChange: (value: T) => void;
	label: string;
}) => (
	<div
		role="radiogroup"
		aria-label={label}
		className="bg-card flex gap-0.5 rounded-lg border p-0.5 text-[13px]"
	>
		{(Object.keys(options) as T[]).map((key) => (
			// biome-ignore lint/a11y/useSemanticElements: segmented control styled as buttons
			<button
				key={key}
				type="button"
				role="radio"
				aria-checked={value === key}
				onClick={() => onChange(key)}
				className={cn(
					"flex-1 rounded-md px-3 py-1.5 transition-colors",
					value === key
						? "bg-accent text-accent-foreground"
						: "text-muted-foreground hover:text-foreground",
				)}
			>
				{options[key]}
			</button>
		))}
	</div>
);

const NoteReader: React.FC<{ contentPath: string; date: string }> = ({
	contentPath,
	date,
}) => {
	const { data, isLoading, error } = useQuery(patchNoteQuery(contentPath));
	if (isLoading) return <Loading />;
	if (error || !data)
		return (
			<p className="text-destructive text-sm">
				Couldn't load this patch note: {error?.message}
			</p>
		);

	return (
		<article className="flex max-w-3xl flex-col gap-4">
			<img
				src={patchNoteImage(data)}
				alt=""
				className="h-56 w-full rounded-2xl object-cover"
			/>
			<span className="text-muted-foreground font-mono text-xs capitalize">
				{data.type} · {format(date, "MMMM d, yyyy")}
			</span>
			<h2 className="text-3xl font-semibold tracking-tight">{data.title}</h2>
			<div className="prose prose-invert max-w-none">
				<ReactMarkdown components={markdownLinks} rehypePlugins={[rehypeRaw]}>
					{data.body}
				</ReactMarkdown>
			</div>
			<div>
				<Button render={<Link to="/create-profile" />} nativeButton={false}>
					Create profile
				</Button>
			</div>
		</article>
	);
};

const MinecraftNotes: React.FC<{ selectedId?: string }> = ({ selectedId }) => {
	const navigate = useNavigate({ from: "/patch-notes" });
	const { data } = useSuspenseQuery(patchNotesQuery);
	const [filter, setFilter] = useState<Filter>("all");
	const shown = data.filter((e) => filter === "all" || e.type === filter);
	const selected = data.find((e) => e.id === selectedId) ?? shown[0];

	return (
		<div className="flex min-h-0 flex-1 flex-wrap">
			<section
				aria-label="All patch notes"
				className="scrollbar flex max-h-full max-w-sm flex-[1_1_300px] flex-col gap-3.5 overflow-y-auto border-r px-5 pb-6"
			>
				<Segmented
					label="Filter patch notes"
					value={filter}
					onChange={setFilter}
					options={{ all: "All", release: "Releases", snapshot: "Snapshots" }}
				/>
				<ul className="flex flex-col gap-1">
					{shown.map((entry) => (
						<li key={entry.id}>
							<button
								type="button"
								onClick={() =>
									navigate({ search: (s) => ({ ...s, id: entry.id }) })
								}
								aria-current={entry.id === selected?.id}
								className={cn(
									"flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors",
									entry.id === selected?.id
										? "bg-accent"
										: "hover:bg-secondary/60",
								)}
							>
								<img
									src={patchNoteImage(entry)}
									alt=""
									loading="lazy"
									className="size-11 shrink-0 rounded-lg object-cover"
								/>
								<span className="flex min-w-0 flex-col gap-0.5">
									<span className="truncate text-sm font-medium">
										{entry.title}
									</span>
									<span className="text-muted-foreground font-mono text-xs capitalize">
										{entry.type} · {format(entry.date, "MMM d")}
									</span>
								</span>
							</button>
						</li>
					))}
				</ul>
			</section>
			<div className="scrollbar max-h-full min-w-0 flex-[999_1_480px] overflow-y-auto px-10 pb-10">
				{selected ? (
					<NoteReader
						key={selected.id}
						contentPath={selected.contentPath}
						date={selected.date}
					/>
				) : null}
			</div>
		</div>
	);
};

const LauncherNotes: React.FC = () => {
	const { data } = useSuspenseQuery({
		queryKey: ["APP_PATCH_NOTES"],
		queryFn: async () => {
			const version = await getVersion();
			const response = await fetch(
				`https://raw.githubusercontent.com/VisualSource/rusty-mc-launcher/${import.meta.env.DEV ? "master" : `v${version}`}/PATCHNOTES.md`,
			);
			return response.text();
		},
	});

	return (
		<div className="scrollbar min-h-0 flex-1 overflow-y-auto px-10 pb-10">
			<article className="prose prose-invert max-w-3xl">
				<ReactMarkdown components={markdownLinks} rehypePlugins={[rehypeRaw]}>
					{data}
				</ReactMarkdown>
			</article>
		</div>
	);
};

function PatchNotesPage() {
	const { id, source = "minecraft" } = Route.useSearch();
	const navigate = useNavigate({ from: "/patch-notes" });

	return (
		<div className="flex h-full min-h-0 flex-col gap-5 pt-4">
			<header className="flex flex-wrap items-center gap-4 px-8">
				<h1 className="flex-1 text-2xl font-semibold">Patch notes</h1>
				<Segmented
					label="Patch notes source"
					value={source}
					onChange={(value) =>
						navigate({
							search: {
								source: value === "launcher" ? "launcher" : undefined,
							},
						})
					}
					options={{ minecraft: "Minecraft", launcher: "Rusty Launcher" }}
				/>
			</header>
			<Suspense fallback={<Loading />}>
				{source === "launcher" ? (
					<LauncherNotes />
				) : (
					<MinecraftNotes selectedId={id} />
				)}
			</Suspense>
		</div>
	);
}
