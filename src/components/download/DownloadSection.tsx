import { useQueue } from "@hook/useQueue";
import { KEY_DOWNLOAD_QUEUE } from "@/hooks/keys";
import { query } from "@/lib/api/plugins/query";
import { queryClient } from "@/lib/api/queryClient";
import type { QueueItemState } from "@/lib/QueueItemState";
import { Button } from "../ui/button";
import DownloadItem from "./DownloadItem";
import SectionDivider from "./SectionDivider";

export const DownloadSection: React.FC<{
	label: string;
	order?: "ASC" | "DESC";
	orderBy?: "priority" | "completed" | "created";
	group: keyof typeof QueueItemState;
}> = ({ group, order, orderBy, label }) => {
	const queue = useQueue(group, orderBy, order);

	if (queue.isError) return null;
	if (queue.isLoading) return null;
	if (!queue.data?.length) return null;

	return (
		<section className="flex flex-col gap-3">
			<SectionDivider label={label} count={queue.data.length}>
				<Button
					size="sm"
					variant="ghost"
					onClick={() => {
						query`DELETE FROM download_queue WHERE state = ${group}`
							.run()
							.then(() => {
								queryClient.invalidateQueries({
									queryKey: [KEY_DOWNLOAD_QUEUE, group],
								});
							});
					}}
				>
					Clear
				</Button>
			</SectionDivider>
			<div className="bg-card divide-y rounded-xl border">
				{queue.data.map((item) => (
					<DownloadItem key={item.id} {...item} />
				))}
			</div>
		</section>
	);
};
