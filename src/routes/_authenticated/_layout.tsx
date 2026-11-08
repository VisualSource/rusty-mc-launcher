import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { Grid2X2 } from "lucide-react";
import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { useDefaultLayout } from "react-resizable-panels";
import { Loading } from "@/components/Loading";
import Sidebar, { SidebarError } from "@/components/library/sidenav/Sidebar";
import { Button } from "@/components/ui/button";
import {
	ResizableHandle,
	ResizablePanel,
	ResizablePanelGroup,
} from "@/components/ui/resizable";

export const Route = createFileRoute("/_authenticated/_layout")({
	component: Layout,
});

function Layout() {
	const [expanded, setExpanded] = useState(true);
	// same id as the v3 autoSaveId, so v4 can migrate the saved layout
	const { defaultLayout, onLayoutChanged } = useDefaultLayout({
		id: "home-layout",
		storage: localStorage,
	});

	return (
		<ResizablePanelGroup
			orientation="horizontal"
			defaultLayout={defaultLayout}
			onLayoutChanged={onLayoutChanged}
		>
			<ResizablePanel
				id="sidebar"
				collapsedSize={0}
				collapsible
				onResize={(size) => setExpanded(size.asPercentage > 0)}
				// v4: plain numbers are pixels, so percentages must be strings
				defaultSize="22%"
				maxSize="22%"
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
				id="main"
				className="@container/home-main flex h-full flex-col"
			>
				<Outlet />
			</ResizablePanel>
		</ResizablePanelGroup>
	);
}
