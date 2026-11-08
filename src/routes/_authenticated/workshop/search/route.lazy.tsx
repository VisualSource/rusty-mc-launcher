import { createLazyFileRoute, ErrorComponent } from "@tanstack/react-router";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";
import { RefreshCcw } from "lucide-react";
import { memo, Suspense } from "react";

import { SearchFilters } from "@/components/workshop/SearchFilters";
import { SearchContent } from "@/components/workshop/SearchContent";
import { SearchBar } from "@/components/workshop/SearchBar";
import { Loading } from "@/components/Loading";
import { Button } from "@/components/ui/button";

const Fallback: React.FC<FallbackProps> = ({ error, resetErrorBoundary }) => {
	return (
		<div
			role="alert"
			className="flex h-full flex-col items-center justify-center gap-4"
		>
			<p>Something went wrong:</p>
			<Button size="sm" onClick={resetErrorBoundary}>
				<RefreshCcw className="mr-2 h-5 w-5" />
				Retry
			</Button>
			<pre className="rounded-lg bg-red-500 px-1.5 py-2 text-center text-xs text-wrap">
				{(error as Error)?.message}
			</pre>
		</div>
	);
};

const WorkshopHome: React.FC = memo(() => {
	return (
		<div className="bg-accent/35 flex h-full overflow-hidden">
			<aside className="scrollbar h-full w-60 space-y-4 overflow-y-scroll pb-6 pl-4">
				<ErrorBoundary FallbackComponent={Fallback}>
					<Suspense fallback={<Loading />}>
						<SearchFilters />
					</Suspense>
				</ErrorBoundary>
			</aside>
			<div className="flex h-full w-full flex-col">
				<SearchBar />
				<SearchContent />
			</div>
		</div>
	);
});
WorkshopHome.displayName = "WorkshopRoot";

export const Route = createLazyFileRoute("/_authenticated/workshop/search")({
	component: WorkshopHome,
	errorComponent: (error) => <ErrorComponent error={error} />,
	pendingComponent: Loading,
});
