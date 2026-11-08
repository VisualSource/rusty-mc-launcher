import { createLazyFileRoute } from "@tanstack/react-router";
import { Suspense, useState, lazy } from "react";

import { DisplayContainer } from "@component/library/dynamic/DisplayContainer";
import { Loading } from "@/components/Loading";

export const Route = createLazyFileRoute("/_authenticated/_layout/")({
	component: Index,
	pendingComponent: Loading,
});

const EditContainer = lazy(
	() => import("@component/library/dynamic/EditContainerLazy"),
);

function Index() {
	const [editMode, setEditMode] = useState(false);

	return (
		<div className="scrollbar ml-4 overflow-x-hidden overflow-y-scroll pr-2">
			{editMode ? (
				<Suspense>
					<EditContainer setEditMode={setEditMode} />
				</Suspense>
			) : (
				<DisplayContainer setEditMode={setEditMode} />
			)}
		</div>
	);
}
