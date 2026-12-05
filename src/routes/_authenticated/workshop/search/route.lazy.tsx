import { createLazyFileRoute, ErrorComponent } from "@tanstack/react-router";
import { RefreshCcw } from "lucide-react";
import { memo, Suspense } from "react";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";
import { Loading } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { SearchBar } from "@/components/workshop/SearchBar";
import { SearchContent } from "@/components/workshop/SearchContent";
import { SearchFilters } from "@/components/workshop/SearchFilters";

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
		<div className="flex h-full min-h-0 overflow-hidden">
			<aside
				aria-label="Filters"
				className="scrollbar flex h-full w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r px-5 pt-5 pb-8"
			>
				<ErrorBoundary FallbackComponent={Fallback}>
					<Suspense fallback={<Loading />}>
						<SearchFilters />
					</Suspense>
				</ErrorBoundary>
			</aside>
			<div className="flex h-full min-w-0 flex-1 flex-col">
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
