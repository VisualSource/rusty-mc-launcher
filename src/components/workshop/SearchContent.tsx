import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Sparkles, TriangleAlert } from "lucide-react";
import {
	getOffset,
	getPage,
	getPaginationItems,
	WorkshopPagination,
} from "@/components/workshop/WorkshopPagination";
import { useSearch } from "@/hooks/useSearch";
import { searchProjects } from "@/lib/api/modrinth/sdk.gen";
import { Skeleton } from "../ui/skeleton";

import { SearchContentCard } from "./SearchContentCard";

const queryContent = async (params: ReturnType<typeof useSearch>) => {
	const { error, data, response } = await searchProjects({
		query: {
			query: params.query,
			facets: JSON.stringify(params.facets.toArray()),
			offset: params.offset,
			limit: params.limit,
			index: params.index,
		},
	});
	if (error) throw error;
	if (!response.ok || !data)
		throw new Error("Failed to load search results", { cause: response });

	const maxPages = getPage(
		data.total_hits,
		data.limit,
		data.total_hits - data.limit,
	);
	const currentPage = getPage(data.total_hits, data.limit, data.offset);
	const items = getPaginationItems(
		maxPages,
		data.limit,
		data.total_hits,
		currentPage,
		data.offset,
	);
	const prev = getOffset(data.offset - data.limit, data.total_hits);
	const next = getOffset(data.offset + data.limit, data.total_hits);

	return {
		prev,
		next,
		currentPage,
		maxPages,
		hits: data.hits,
		totalHits: data.total_hits,
		links: items,
	};
};

export const SearchContent: React.FC = () => {
	const search = useSearch();
	const { isPending, isError, error, data, isPlaceholderData } = useQuery({
		queryKey: [
			"MODRINTH_SERACH",
			search.query,
			search.index,
			search.limit,
			search.facets,
			search.offset,
		],
		queryFn: () => queryContent(search),
		placeholderData: keepPreviousData,
	});

	if (isPending)
		return (
			<div className="scrollbar flex-1 overflow-y-auto px-8 py-5">
				<div className="bg-card divide-y rounded-xl border">
					{Array.from({ length: search.limit }).map((_, i) => (
						<div
							// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
							key={`skeleton_${i + 1}`}
							className="flex items-center gap-4 px-4 py-3.5"
						>
							<Skeleton className="size-14 rounded-xl" />
							<div className="flex flex-1 flex-col gap-2">
								<Skeleton className="h-4 w-48" />
								<Skeleton className="h-3.5 w-full max-w-md" />
								<Skeleton className="h-4 w-24" />
							</div>
						</div>
					))}
				</div>
			</div>
		);

	if (isError)
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
				<TriangleAlert className="text-muted-foreground size-12" />
				<h3 className="text-lg font-semibold">
					Failed to load search results!
				</h3>
				<pre className="text-sm">
					<code>{error?.message}</code>
				</pre>
			</div>
		);

	if (!data?.hits.length)
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
				<Sparkles className="text-muted-foreground size-12" />
				<h3 className="text-lg font-semibold">No results found!</h3>
			</div>
		);

	return (
		<div className="scrollbar flex-1 overflow-y-auto px-8 pt-5 pb-4">
			<p className="text-muted-foreground mb-3 text-sm">
				{data.totalHits.toLocaleString()} results
			</p>
			<div className="bg-card divide-y overflow-hidden rounded-xl border">
				{data.hits.map((e) => (
					<SearchContentCard key={e.project_id} project={e} />
				))}
			</div>
			<WorkshopPagination
				isPlaceHolder={isPlaceholderData}
				offsetNext={data?.next ?? 0}
				offsetPrev={data?.prev ?? 0}
				isLoading={isPending}
				isError={isError}
				totalHits={data?.totalHits ?? 0}
				currentPage={data?.currentPage ?? 0}
				maxPages={data?.maxPages ?? 0}
				items={data?.links ?? []}
			/>
		</div>
	);
};
