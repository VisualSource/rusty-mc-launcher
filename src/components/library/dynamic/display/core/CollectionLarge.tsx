import { Link } from "@tanstack/react-router";
import { Layers3 } from "lucide-react";
import { memo } from "react";
import useCategoryGroup from "@/hooks/useCategoryGroup";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import PlayButton from "@/components/ui/play";

export const CollectionLargeLoading: React.FC = memo(() => {
	return (
		<>
			{Array.from({ length: 8 }).map((_, i) => (
				// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
				<div className="w-[256px] space-y-3" key={`fav_profile_skel_${i + 1}`}>
					<div className="space-y-1 text-sm">
						<Skeleton className="h-5 w-20" />
						<Skeleton className="h-4 w-10" />
					</div>
					<div className="overflow-hidden rounded-md">
						<Skeleton className="h-64 w-64 rounded-lg" />
					</div>
					<div className="flex gap-4">
						<Skeleton className="h-10 w-full" />
						<Skeleton className="h-10 w-full" />
					</div>
				</div>
			))}
		</>
	);
});

const CollectionLarge: React.FC<{ cat: string }> = ({ cat }) => {
	const data = useCategoryGroup(cat);

	return (
		<>
			{data.length === 0 ? (
				<div className="flex h-80 w-full items-center justify-center">
					No Profiles Yet!
				</div>
			) : (
				data.map((value) => (
					<div className="w-[256px] space-y-3" key={value.id}>
						<div className="space-y-1 text-sm">
							<h3 className="line-clamp-2 text-lg leading-none font-medium">
								{value.name}
							</h3>
							<p className="text-muted-foreground text-xs">
								{value.loader.replace(/^\w/, value.loader[0].toUpperCase())}{" "}
								{value.version}
							</p>
						</div>
						<div className="overflow-hidden rounded-md">
							<div className="bg-accent flex h-64 w-64 items-center justify-center rounded-lg">
								{value.icon ? (
									<img
										className="aspect-square h-full object-fill transition-all hover:scale-105"
										src={value.icon}
										alt={value.name}
									/>
								) : (
									<Layers3 />
								)}
							</div>
						</div>
						<div className="flex gap-4">
							<Button className="flex-1" variant="secondary" asChild>
								<Link to="/profile/$id" params={{ id: value.id }}>
									View
								</Link>
							</Button>
							<PlayButton className="flex-1" profile={value} />
						</div>
					</div>
				))
			)}
		</>
	);
};

export default CollectionLarge;
