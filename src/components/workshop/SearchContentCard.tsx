import { Link } from "@tanstack/react-router";
import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";
import { Download, FileImage, Heart } from "lucide-react";
import { memo } from "react";
import type { ProjectResult } from "@/lib/api/modrinth";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Badge } from "../ui/badge";

const compact = (n: number) =>
	n.toLocaleString(undefined, {
		notation: "compact",
		maximumFractionDigits: 1,
	});

export const SearchContentCard: React.FC<{ project: ProjectResult }> = memo(
	({ project }) => {
		return (
			<Link
				to="/workshop/project/$id"
				params={{ id: project.project_id }}
				className="hover:bg-secondary/60 flex items-center gap-4 px-4 py-3.5 transition-colors"
			>
				<Avatar className="size-14 rounded-xl after:rounded-xl">
					<AvatarImage
						className="rounded-xl"
						src={project.icon_url ?? undefined}
					/>
					<AvatarFallback className="rounded-xl">
						<FileImage />
					</AvatarFallback>
				</Avatar>
				<div className="flex min-w-0 flex-1 flex-col gap-1">
					<div className="flex items-baseline gap-2" title={project.title}>
						<span className="truncate font-medium">
							{project.title ?? "Unknown Project"}
						</span>
						<span className="text-muted-foreground shrink-0 text-xs">
							by {project.author}
						</span>
					</div>
					<p className="text-muted-foreground line-clamp-1 text-sm">
						{project.description}
					</p>
					<div className="flex flex-wrap gap-1">
						{project.display_categories?.map((cat) => (
							<Badge
								variant="secondary"
								key={`${project.project_id}_${cat}`}
								className="capitalize"
							>
								{cat}
							</Badge>
						))}
					</div>
				</div>
				<div className="text-muted-foreground hidden shrink-0 flex-col items-end gap-1 font-mono text-xs sm:flex">
					<span className="flex items-center gap-1.5" title="Downloads">
						<Download className="size-3.5" />
						{compact(project.downloads)}
					</span>
					<span className="flex items-center gap-1.5" title="Follows">
						<Heart className="size-3.5" />
						{compact(project.follows)}
					</span>
					<span title="Updated">
						{formatDistanceToNowStrict(project.date_modified, {
							addSuffix: true,
						})}
					</span>
				</div>
			</Link>
		);
	},
);
SearchContentCard.displayName = "SearchContentCard";
