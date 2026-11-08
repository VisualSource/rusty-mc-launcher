import {
	Gamepad2,
	HardDriveDownload,
	LaptopMinimal,
	Users2,
} from "lucide-react";
import {
	Link,
	Outlet,
	createFileRoute,
	useLocation,
} from "@tanstack/react-router";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/settings")({
	component: Settings,
});

function Settings() {
	const location = useLocation();

	return (
		<div className="bg-card flex h-full flex-col space-y-8 lg:flex-row lg:space-y-0 lg:space-x-12">
			<aside className="-mx-4 px-10 py-10 lg:w-1/5">
				<nav className="flex space-x-2 lg:flex-col lg:space-y-1 lg:space-x-0">
					<Link
						className={cn(
							buttonVariants({ variant: "ghost" }),
							location.pathname === "/settings"
								? "bg-muted hover:bg-muted"
								: "hover:bg-transparent hover:underline",
							"justify-start",
						)}
						to="/settings"
					>
						<LaptopMinimal /> System
					</Link>
					<Link
						className={cn(
							buttonVariants({ variant: "ghost" }),
							location.pathname === "/settings/game"
								? "bg-muted hover:bg-muted"
								: "hover:bg-transparent hover:underline",
							"justify-start",
						)}
						to="/settings/game"
					>
						<Gamepad2 /> Game
					</Link>
					<Link
						className={cn(
							buttonVariants({ variant: "ghost" }),
							location.pathname === "/settings/accounts"
								? "bg-muted hover:bg-muted"
								: "hover:bg-transparent hover:underline",
							"justify-start",
						)}
						to="/settings/accounts"
					>
						<Users2 /> Accounts
					</Link>
					<Link
						className={cn(
							buttonVariants({ variant: "ghost" }),
							location.pathname === "/settings/download"
								? "bg-muted hover:bg-muted"
								: "hover:bg-transparent hover:underline",
							"justify-start",
						)}
						to="/settings/download"
					>
						<HardDriveDownload /> Downloads
					</Link>
				</nav>
			</aside>
			<div className="scrollbar h-full flex-1 overflow-y-scroll py-4 pr-10">
				<Outlet />
			</div>
		</div>
	);
}
