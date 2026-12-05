import { Avatar, AvatarFallback, AvatarImage } from "@component/ui/avatar";
import { formatDistanceToNowStrict } from "date-fns/formatDistanceToNowStrict";
import {
	ArrowUpFromLine,
	FileDiff,
	Monitor,
	PackagePlus,
	RefreshCcw,
	Trash2,
} from "lucide-react";
import { KEY_DOWNLOAD_QUEUE } from "@/hooks/keys";
import { query } from "@/lib/api/plugins/query";
import { invalidateQueries, queryClient } from "@/lib/api/queryClient";
import type { QueueItem } from "@/lib/models/download_queue";
import { QueueItemState } from "@/lib/QueueItemState";
import { Button } from "../ui/button";

const QueuItemContent: React.FC<{ state: QueueItem["state"]; id: string }> = ({
	state,
	id,
}) => {
	switch (state) {
		case "ERRORED":
			return (
				<div className="flex gap-2">
					<Button
						title="Retry"
						onClick={async () => {
							await query`UPDATE download_queue SET state = ${QueueItemState.PENDING} WHERE id = ${id};`.run();
							await invalidateQueries([
								[KEY_DOWNLOAD_QUEUE, QueueItemState.PENDING],
								[KEY_DOWNLOAD_QUEUE, QueueItemState.ERRORED],
							]);
						}}
						size="icon-sm"
						variant="outline"
					>
						<RefreshCcw />
					</Button>
					<Button
						title="Delete"
						onClick={async () => {
							await query`DELETE FROM download_queue WHERE id = ${id};`.run();
							await queryClient.invalidateQueries({
								queryKey: [KEY_DOWNLOAD_QUEUE, QueueItemState.ERRORED],
							});
						}}
						size="icon-sm"
						variant="ghost"
					>
						<Trash2 />
					</Button>
				</div>
			);
		case "COMPLETED":
			return (
				<div>
					<Button
						title="Delete"
						onClick={async () => {
							await query`DELETE FROM download_queue WHERE id = ${id};`.run();
							await queryClient.invalidateQueries({
								queryKey: [KEY_DOWNLOAD_QUEUE, QueueItemState.COMPLETED],
							});
						}}
						size="icon-sm"
						variant="ghost"
					>
						<Trash2 />
					</Button>
				</div>
			);
		case "POSTPONED":
			return (
				<div>
					<Button
						onClick={async () => {
							await query`UPDATE download_queue SET state = ${QueueItemState.PENDING} WHERE id = ${id};`.run();
							await invalidateQueries([
								[KEY_DOWNLOAD_QUEUE, QueueItemState.PENDING],
								[KEY_DOWNLOAD_QUEUE, QueueItemState.POSTPONED],
							]);
						}}
						title="Enqueue"
						size="icon-sm"
						variant="outline"
					>
						<ArrowUpFromLine />
					</Button>
				</div>
			);
		case "PENDING":
			return null;
		default:
			return null;
	}
};

const DownloadItem: React.FC<QueueItem> = ({
	id,
	state,
	display_name,
	content_type,
	completed,
	icon,
}) => {
	return (
		<div className="flex items-center gap-3 px-4 py-3">
			<Avatar className="size-10 rounded-lg after:rounded-lg">
				<AvatarImage className="rounded-lg" src={icon ?? undefined} />
				<AvatarFallback className="rounded-lg">
					{content_type === "Client" ? (
						<Monitor className="size-4" />
					) : content_type === "Mod" ? (
						<PackagePlus className="size-4" />
					) : (
						<FileDiff className="size-4" />
					)}
				</AvatarFallback>
			</Avatar>
			<div className="flex min-w-0 flex-1 flex-col gap-0.5">
				<span className="truncate text-sm font-medium">{display_name}</span>
				<span className="text-muted-foreground text-xs">
					{content_type}
					{completed
						? ` · Finished ${formatDistanceToNowStrict(completed, { addSuffix: true })}`
						: null}
				</span>
			</div>
			<QueuItemContent state={state} id={id} />
		</div>
	);
};

export default DownloadItem;
