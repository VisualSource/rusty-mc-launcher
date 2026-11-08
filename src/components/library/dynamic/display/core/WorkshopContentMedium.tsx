import { LazyLoadImage } from "react-lazy-load-image-component";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { FileImage } from "lucide-react";
import { memo } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@component/ui/avatar";
import { searchProjects } from "@lib/api/modrinth/sdk.gen";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export const WorkshopContentMediumSkeleton: React.FC = memo(() => {
	return (
		<>
			{Array.from({ length: 8 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
				<div className="w-[200px] space-y-3" key={`fav_profile_skel_${i + 1}`}>
					<div className="space-y-1 text-sm">
						<Skeleton className="h-[200px] w-[200px]" />
					</div>
					<div className="flex items-center gap-2 space-y-1 px-2 text-sm">
						<Skeleton className="aspect-square h-10 w-10 rounded-full" />
						<Skeleton className="h-10 w-full" />
					</div>
					<div className="space-y-1">
						<Skeleton className="h-10 w-full" />
					</div>
				</div>
			))}
		</>
	);
});

const WorkshopContentMedium: React.FC<{ content: string; sort: string }> = ({
	content,
	sort,
}) => {
	const { data, error } = useSuspenseQuery({
		queryKey: ["MODRINTH", content, sort],
		queryFn: async () => {
			const { error, data } = await searchProjects({
				query: {
					limit: 10,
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
				<div
					className="flex w-[200px] flex-col space-y-3"
					key={value.project_id}
				>
					<div className="h-[200px] overflow-hidden rounded-md">
						<LazyLoadImage
							effect="blur"
							className="aspect-square h-full w-full object-cover transition-all! hover:scale-105"
							alt={value.title ?? "Unnamed project"}
							wrapperProps={{
								style: { transitionDelay: "1s" },
							}}
							src={
								value.featured_gallery ??
								value.gallery?.at(0) ??
								value.icon_url ??
								""
							}
						/>
					</div>
					<div className="flex items-center gap-2 space-y-1 px-2 text-sm">
						<Avatar>
							<AvatarImage src={value.icon_url ?? undefined} />
							<AvatarFallback>
								<FileImage />
							</AvatarFallback>
						</Avatar>
						<h3
							title={value.title}
							className="line-clamp-2 leading-none font-medium"
						>
							{value.title}
						</h3>
					</div>

					<Button asChild className="w-full">
						<Link to="/workshop/project/$id" params={{ id: value.project_id }}>
							View
						</Link>
					</Button>
				</div>
			))}
		</>
	);
};

export default WorkshopContentMedium;
