import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { format } from "date-fns/format";
import { memo } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { patchNotesQuery } from "@/lib/api/minecraft/patchNotes";

export const PatchNotesSkeletons: React.FC = memo(() => (
	<>
		{Array.from({ length: 4 }, (_, i) => (
			// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
			<Skeleton className="h-16 rounded-xl" key={`patch_skel_${i + 1}`} />
		))}
	</>
));

const PatchNotes: React.FC = memo(() => {
	const { data } = useSuspenseQuery(patchNotesQuery);

	return (
		<>
			{data.slice(0, 4).map((entry) => (
				<li key={entry.id}>
					<Link
						to="/patch-notes"
						search={{ id: entry.id }}
						className="bg-card hover:border-input flex flex-col gap-1 rounded-xl border px-3.5 py-3 transition-colors"
					>
						<span className="text-muted-foreground font-mono text-[11px] capitalize">
							{entry.type} · {format(entry.date, "MMM d, yyyy")}
						</span>
						<span className="text-sm font-medium">{entry.title}</span>
					</Link>
				</li>
			))}
		</>
	);
});
PatchNotes.displayName = "PatchNotes";

export default PatchNotes;
