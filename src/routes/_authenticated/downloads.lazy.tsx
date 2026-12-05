import SectionDivider from "@component/download/SectionDivider";
import { Avatar, AvatarFallback, AvatarImage } from "@component/ui/avatar";
import { useCurrentQueue, useQueue } from "@hook/useQueue";
import { createLazyFileRoute } from "@tanstack/react-router";
import { FileDiff, Monitor, PackagePlus } from "lucide-react";
import DownloadItem from "@/components/download/DownloadItem";
import { DownloadSection } from "@/components/download/DownloadSection";
import { Loading } from "@/components/Loading";
import { useDownloadProgress } from "@/hooks/useDownloadProgress";
import { QueueItemState } from "@/lib/QueueItemState";

export const Route = createLazyFileRoute("/_authenticated/downloads")({
	component: Download,
	pendingComponent: Loading,
});

const CurrentDownload: React.FC = () => {
	const current = useCurrentQueue();
	const progress = useDownloadProgress();

	if (!current || !progress)
		return (
			<p className="text-muted-foreground bg-card rounded-xl border border-dashed p-6 text-center text-sm">
				Nothing is downloading right now.
			</p>
		);

	const { percent } = progress;

	return (
		<section
			aria-label="Current download"
			className="bg-card flex items-center gap-5 rounded-xl border p-5"
		>
			<Avatar className="size-20 rounded-xl after:rounded-xl">
				<AvatarImage className="rounded-xl" src={current.icon ?? undefined} />
				<AvatarFallback className="rounded-xl">
					{current.content_type === "Client" ? (
						<Monitor />
					) : current.content_type === "Mod" ? (
						<PackagePlus />
					) : (
						<FileDiff />
					)}
				</AvatarFallback>
			</Avatar>
			<div className="flex min-w-0 flex-1 flex-col gap-2">
				<div className="flex items-baseline gap-3">
					<span className="flex-1 truncate text-lg font-semibold">
						{current.display_name}
					</span>
					<span className="text-primary font-mono text-sm">{percent}%</span>
				</div>
				<span
					className="bg-input block h-1.5 rounded-full"
					role="progressbar"
					aria-valuenow={percent}
					aria-valuemin={0}
					aria-valuemax={100}
					aria-label="Download progress"
				>
					<span
						className="bg-primary block h-1.5 rounded-full transition-all"
						style={{ width: `${percent}%` }}
					/>
				</span>
				<div className="text-muted-foreground flex justify-between gap-3 text-xs">
					<span className="truncate">{progress.status}</span>
					<span className="font-mono">
						{progress.amount} / {progress.max}
					</span>
				</div>
			</div>
		</section>
	);
};

function Download() {
	const queueNext = useQueue(QueueItemState.PENDING);

	return (
		<div className="flex flex-col gap-7 px-8 pt-4 pb-10">
			<h1 className="text-2xl font-semibold">Downloads</h1>
			<CurrentDownload />

			{!queueNext.isError && !queueNext.isLoading ? (
				<section className="flex flex-col gap-3">
					<SectionDivider
						label="Up next"
						count={queueNext?.data?.length ?? 0}
					/>
					{queueNext?.data?.length ? (
						<div className="bg-card divide-y rounded-xl border">
							{queueNext.data.map((item) => (
								<DownloadItem key={item.id} {...item} />
							))}
						</div>
					) : (
						<p className="text-muted-foreground text-sm">
							There are no downloads in queue.
						</p>
					)}
				</section>
			) : null}

			<DownloadSection label="Postponed" group={QueueItemState.POSTPONED} />
			<DownloadSection
				label="Completed"
				orderBy="completed"
				group={QueueItemState.COMPLETED}
			/>
			<DownloadSection
				label="Errored"
				group={QueueItemState.ERRORED}
				order="ASC"
			/>
		</div>
	);
}
