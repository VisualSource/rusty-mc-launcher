import { Link } from "@tanstack/react-router";
import { memo, Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorFallback } from "../../content/ErrorFallback";
import WorkshopContentMedium, {
	WorkshopContentMediumSkeleton,
} from "./core/WorkshopContentMedium";
import { HomeCard } from "./HomeCard";

const SORT_TITLE: Record<string, string> = {
	updated: "Recently updated",
	newest: "New",
	downloads: "Most downloaded",
	follows: "Popular",
	relevance: "Trending",
};
const CONTENT_TITLE: Record<string, string> = {
	modpack: "modpacks",
	mod: "mods",
	resourcepack: "resource packs",
	shaderpack: "shaders",
};

const ModrinthWorkshopDisplay = memo(
	({ params }: { params: Record<string, string> }) => (
		<HomeCard
			className="flex-[2_1_420px]"
			title={`${SORT_TITLE[params.sort] ?? "Popular"} ${CONTENT_TITLE[params.content] ?? `${params.content}s`}`}
			action={<Link to="/workshop/search">Browse workshop</Link>}
		>
			<ul className="bg-card flex flex-col overflow-hidden rounded-xl border">
				<ErrorBoundary fallbackRender={ErrorFallback as () => React.ReactNode}>
					<Suspense fallback={<WorkshopContentMediumSkeleton />}>
						<WorkshopContentMedium
							content={params.content}
							sort={params.sort}
						/>
					</Suspense>
				</ErrorBoundary>
			</ul>
		</HomeCard>
	),
);
ModrinthWorkshopDisplay.displayName = "ModrinthWorkshopDisplay";

export default ModrinthWorkshopDisplay;
