import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
	Gamepad2,
	HardDriveDownload,
	LaptopMinimal,
	Users2,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
	component: Settings,
});

const NAV = [
	{ to: "/settings", label: "General", icon: LaptopMinimal },
	{ to: "/settings/game", label: "Game", icon: Gamepad2 },
	{ to: "/settings/accounts", label: "Accounts", icon: Users2 },
	{
		to: "/settings/download",
		label: "Downloads & folders",
		icon: HardDriveDownload,
	},
] as const;

function Settings() {
	return (
		<div className="flex min-h-full flex-wrap">
			<aside className="flex flex-[1_1_200px] flex-col gap-3.5 border-r px-5 pt-4 pb-8 lg:max-w-60">
				<h1 className="text-2xl font-semibold">Settings</h1>
				<nav aria-label="Settings sections" className="flex flex-col gap-0.5">
					{NAV.map(({ to, label, icon: Icon }) => (
						<Link
							key={to}
							to={to}
							activeOptions={{ exact: true }}
							className="text-muted-foreground hover:bg-secondary/60 hover:text-foreground flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors"
							activeProps={{
								className: "bg-accent! text-accent-foreground!",
							}}
						>
							<Icon className="size-4" />
							{label}
						</Link>
					))}
				</nav>
			</aside>
			<div className="flex min-w-0 flex-[999_1_480px] flex-col px-8 pt-4 pb-10">
				<div className="flex max-w-3xl flex-col gap-7">
					<Outlet />
				</div>
			</div>
		</div>
	);
}
