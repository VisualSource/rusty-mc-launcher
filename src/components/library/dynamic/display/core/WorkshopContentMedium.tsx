import { Avatar, AvatarFallback, AvatarImage } from "@component/ui/avatar";
import { searchProjects } from "@lib/api/modrinth/sdk.gen";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Package } from "lucide-react";
import { memo } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export const WorkshopContentMediumSkeleton: React.FC = memo(() => (
	<>
		{Array.from({ length: 5 }, (_, i) => (
			<li
				className="flex items-center gap-3.5 border-b px-4 py-3 last:border-b-0"
				// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
				key={`workshop_skel_${i + 1}`}
			>
				<Skeleton className="size-9 rounded-lg" />
				<span className="flex flex-1 flex-col gap-1.5">
					<Skeleton className="h-4 w-32" />
					<Skeleton className="h-3 w-64 max-w-full" />
				</span>
			</li>
		))}
	</>
));

const WorkshopContentMedium: React.FC<{ content: string; sort: string }> = ({
	content,
	sort,
}) => {
	const { data, error } = useSuspenseQuery({
		queryKey: ["MODRINTH", content, sort],
		queryFn: async () => {
			const { error, data } = await searchProjects({
				query: {
					limit: 5,
					facets: `[["project_type:${content}"]]`,
					index: sort as
						| "relevance"
						| "downloads"
						| "follows"
						| "newest"
						| "updated",
				},
			});
			if (error) throw error;
			return data;
		},
	});
	if (error) throw error;

	return (
		<>
			{data.hits.map((value) => (
				<li key={value.project_id} className="border-b last:border-b-0">
					<Link
						to="/workshop/project/$id"
						params={{ id: value.project_id }}
						className="hover:bg-secondary/60 flex items-center gap-3.5 px-4 py-3 transition-colors"
					>
						<Avatar className="size-9 rounded-lg after:rounded-lg">
							<AvatarImage
								className="rounded-lg"
								src={value.icon_url ?? undefined}
								alt=""
							/>
							<AvatarFallback className="rounded-lg">
								<Package className="size-4" />
							</AvatarFallback>
						</Avatar>
						<span className="flex min-w-0 flex-1 flex-col">
							<span className="truncate text-sm font-medium">
								{value.title}
							</span>
							<span className="text-muted-foreground truncate text-xs">
								{value.description}
							</span>
						</span>
						<span className="text-muted-foreground font-mono text-xs">
							{Intl.NumberFormat(undefined, { notation: "compact" }).format(
								value.downloads,
							)}
						</span>
					</Link>
				</li>
			))}
		</>
	);
};

export default WorkshopContentMedium;
