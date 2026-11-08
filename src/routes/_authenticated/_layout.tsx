import { Link, Outlet, createFileRoute } from "@tanstack/react-router";
import { ErrorBoundary } from "react-error-boundary";
import { Suspense, useState } from "react";
import { Grid2X2 } from "lucide-react";

import {
	ResizablePanelGroup,
	ResizablePanel,
	ResizableHandle,
} from "@/components/ui/resizable";
import Sidebar, { SidebarError } from "@/components/library/sidenav/Sidebar";
import { Button } from "@/components/ui/button";
import { Loading } from "@/components/Loading";

export const Route = createFileRoute("/_authenticated/_layout")({
	component: Layout,
});

function Layout() {
	const [expanded, setExpanded] = useState(true);

	return (
		<ResizablePanelGroup
			direction="horizontal"
			autoSave="true"
			autoSaveId="home-layout"
		>
			<ResizablePanel
				tagName="section"
				order={0}
				collapsedSize={0}
				collapsible
				onCollapse={() => setExpanded(false)}
				onExpand={() => setExpanded(true)}
				defaultSize={22}
				maxSize={22}
				className="flex h-full"
			>
				<div className="animate-in fade-in-5 flex grow flex-col overflow-hidden">
					{expanded ? (
						<>
							<div className="flex gap-1.5 bg-zinc-950 p-2 shadow-lg">
								<Button
									size="sm"
									variant="secondary"
									className="w-full shrink justify-start rounded-sm"
									asChild
								>
									<Link to="/">HOME</Link>
								</Button>
								<Button
									size="sm"
									variant="outline"
									asChild
									className="rounded-sm"
								>
									<Link title="View collections" to="/collections">
										<Grid2X2 />
									</Link>
								</Button>
							</div>
							<ErrorBoundary FallbackComponent={SidebarError}>
								<Suspense fallback={<Loading />}>
									<Sidebar />
								</Suspense>
							</ErrorBoundary>
						</>
					) : null}
				</div>
			</ResizablePanel>
			<ResizableHandle withHandle />
			<ResizablePanel
				tagName="section"
				order={1}
				className="@container/home-main flex h-full flex-col"
			>
				<Outlet />
			</ResizablePanel>
		</ResizablePanelGroup>
	);
}
