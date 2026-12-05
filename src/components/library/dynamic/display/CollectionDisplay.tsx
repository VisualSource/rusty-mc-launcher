import { Link } from "@tanstack/react-router";
import { memo, Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import useCategories from "@/hooks/useCategories";
import { ErrorFallback } from "../../content/ErrorFallback";
import CollectionLarge, {
	CollectionLargeLoading,
} from "./core/CollectionLarge";
import { HomeCard } from "./HomeCard";

const CollectionDisplay = memo(
	({ params }: { params: Record<string, string> }) => {
		const cats = useCategories();
		const cat = cats.find((e) => e.metadata === params.id);

		return (
			<HomeCard
				className="basis-full"
				title={cat?.value ?? "Collection"}
				action={<Link to="/collections">All collections</Link>}
			>
				<div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5">
					<ErrorBoundary
						fallbackRender={ErrorFallback as () => React.ReactNode}
					>
						<Suspense fallback={<CollectionLargeLoading />}>
							<CollectionLarge cat={params.id} />
						</Suspense>
					</ErrorBoundary>
				</div>
			</HomeCard>
		);
	},
);
CollectionDisplay.displayName = "CollectionDisplay";

export default CollectionDisplay;
