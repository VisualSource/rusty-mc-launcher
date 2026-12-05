import { Link } from "@tanstack/react-router";
import { memo, Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { ErrorFallback } from "../../content/ErrorFallback";
import PatchNotes, { PatchNotesSkeletons } from "./core/PatchNotes";
import { HomeCard } from "./HomeCard";

const MojangPatchNotesDisplay = memo(() => (
	<HomeCard
		className="flex-[1_1_280px]"
		title="Patch notes"
		action={<Link to="/patch-notes">All notes</Link>}
	>
		<ul className="flex flex-col gap-2">
			<ErrorBoundary fallbackRender={ErrorFallback as () => React.ReactNode}>
				<Suspense fallback={<PatchNotesSkeletons />}>
					<PatchNotes />
				</Suspense>
			</ErrorBoundary>
		</ul>
	</HomeCard>
));
MojangPatchNotesDisplay.displayName = "MojangPatchNotesDisplay";

export default MojangPatchNotesDisplay;
