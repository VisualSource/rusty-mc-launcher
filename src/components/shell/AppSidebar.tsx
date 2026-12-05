import Shake, { ShakeScreen } from "@shakebugs/browser";
import { Link, type LinkProps } from "@tanstack/react-router";
import { exit } from "@tauri-apps/plugin-process";
import {
	Bug,
	Compass,
	DoorOpen,
	Download,
	FileText,
	Layers,
	LibraryBig,
	LogIn,
	LogOut,
	Plus,
	Settings2,
	Shirt,
	Users2,
} from "lucide-react";
import { Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import PlayButton from "@/components/ui/play";
import { useDownloadProgress } from "@/hooks/useDownloadProgress";
import { useProfiles } from "@/hooks/useProfiles";
import { useCurrentQueue, useQueue } from "@/hooks/useQueue";
import useUser from "@/hooks/useUser";
import import_profiles from "@/lib/system/import_profiles";
import { ImportModpackDialog } from "./ImportModpackDialog";
import { ProfileIcon } from "./ProfileIcon";

const NAV: {
	to: LinkProps["to"];
	label: string;
	icon: React.ComponentType<{ className?: string }>;
	exact?: boolean;
}[] = [
	{ to: "/", label: "Library", icon: LibraryBig, exact: true },
	{ to: "/workshop/search", label: "Workshop", icon: Compass },
	{ to: "/collections", label: "Collections", icon: Layers },
	{ to: "/skins", label: "Skins", icon: Shirt },
	{ to: "/downloads", label: "Downloads", icon: Download },
	{ to: "/patch-notes", label: "Patch notes", icon: FileText },
];

const navItem =
	"flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground";
const navItemActive = "bg-sidebar-accent font-medium text-sidebar-foreground";

const PendingBadge: React.FC = () => {
	const { data } = useQueue("PENDING");
	if (!data?.length) return null;
	return (
		<span className="bg-primary text-primary-foreground rounded-full px-1.5 font-mono text-[11px] font-semibold">
			{data.length}
		</span>
	);
};

const RecentProfiles: React.FC = () => {
	const profiles = useProfiles();
	const recent = [...profiles]
		.sort((a, b) =>
			(b.last_played ?? b.date_created).localeCompare(
				a.last_played ?? a.date_created,
			),
		)
		.slice(0, 4);

	if (!recent.length) {
		return (
			<p className="text-muted-foreground px-2.5 text-xs">No profiles yet.</p>
		);
	}

	return (
		<ul className="flex flex-col gap-0.5">
			{recent.map((profile) => (
				<li
					key={profile.id}
					className="hover:bg-sidebar-accent/60 flex items-center gap-2 rounded-lg px-1.5 py-1"
				>
					<Link
						to="/profile/$id"
						params={{ id: profile.id }}
						className="flex min-w-0 flex-1 items-center gap-2.5"
					>
						<ProfileIcon
							name={profile.name}
							icon={profile.icon}
							className="size-7"
						/>
						<span className="flex min-w-0 flex-col">
							<span className="truncate text-[13px] font-medium">
								{profile.name}
							</span>
							<span className="text-muted-foreground font-mono text-[11px] capitalize">
								{profile.loader} · {profile.version}
							</span>
						</span>
					</Link>
					<PlayButton
						profile={profile}
						compact
						variant="outline"
						size="icon-sm"
						aria-label={`Play ${profile.name}`}
					/>
				</li>
			))}
		</ul>
	);
};

const DownloadCard: React.FC = () => {
	const current = useCurrentQueue();
	const progress = useDownloadProgress();
	if (!current || !progress) return null;
	const { percent } = progress;

	return (
		<Link
			to="/downloads"
			className="bg-card flex flex-col gap-2 rounded-xl border p-3"
		>
			<span className="flex justify-between gap-2 text-xs">
				<span className="truncate font-medium">{current.display_name}</span>
				<span className="text-muted-foreground font-mono">{percent}%</span>
			</span>
			<span
				className="bg-input block h-1 rounded-full"
				role="progressbar"
				aria-valuenow={percent}
				aria-valuemin={0}
				aria-valuemax={100}
				aria-label="Download progress"
			>
				<span
					className="bg-primary block h-1 rounded-full transition-all"
					style={{ width: `${percent}%` }}
				/>
			</span>
			<span className="text-muted-foreground truncate text-[11px]">
				{progress.status}
			</span>
		</Link>
	);
};

const AccountMenu: React.FC = () => {
	const { account, isLoading, login, logout } = useUser();
	const name = isLoading
		? "Loading…"
		: (account?.name ?? account?.username ?? "Signed out");

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className="hover:bg-sidebar-accent/60 flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-left"
				aria-label="Account menu"
			>
				<Avatar className="size-8 rounded-md after:rounded-md">
					<AvatarImage
						className="rounded-md"
						src={
							account
								? `https://visage.surgeplay.com/face/256/${account.id}`
								: undefined
						}
						alt=""
					/>
					<AvatarFallback className="rounded-md">
						{name.charAt(0)}
					</AvatarFallback>
				</Avatar>
				<span className="flex min-w-0 flex-col">
					<span className="truncate text-[13px] font-medium">{name}</span>
					<span className="text-muted-foreground text-[11px]">
						{account ? "Microsoft account" : "Not signed in"}
					</span>
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent side="top" align="start" className="w-56">
				{account ? (
					<>
						<DropdownMenuItem render={<Link to="/settings/accounts" />}>
							<Users2 /> Accounts
						</DropdownMenuItem>
						<DropdownMenuItem onClick={() => logout()}>
							<LogOut /> Sign out
						</DropdownMenuItem>
					</>
				) : (
					<DropdownMenuItem
						onClick={() => login().catch((e) => console.error(e))}
					>
						<LogIn /> Sign in
					</DropdownMenuItem>
				)}
				<DropdownMenuSeparator />
				<DropdownMenuItem onClick={() => Shake.show(ShakeScreen.NEW_TICKET)}>
					<Bug /> Report a bug
				</DropdownMenuItem>
				<DropdownMenuItem onClick={() => exit()}>
					<DoorOpen /> Exit
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
};

export const AppSidebar: React.FC = () => {
	const [importOpen, setImportOpen] = useState(false);

	return (
		<nav
			aria-label="Main"
			className="bg-sidebar text-sidebar-foreground border-sidebar-border flex w-60 shrink-0 flex-col gap-5 border-r px-3 pt-3 pb-3"
		>
			<Link to="/" className="flex items-center gap-2.5 px-2">
				<img src="/logo.svg" alt="" className="size-8" />

				<span className="text-sm font-semibold">Rusty Launcher</span>
			</Link>

			<ul className="flex flex-col gap-0.5">
				{NAV.map(({ to, label, icon: Icon, exact }) => (
					<li key={label}>
						<Link
							to={to}
							activeOptions={{ exact }}
							className={navItem}
							activeProps={{ className: navItemActive }}
						>
							<Icon className="size-4.5" />
							<span className="flex-1">{label}</span>
							{to === "/downloads" ? <PendingBadge /> : null}
						</Link>
					</li>
				))}
			</ul>

			<section className="flex min-h-0 flex-col gap-1.5">
				<div className="flex items-center justify-between px-2.5">
					<h2 className="text-muted-foreground text-[11px] font-medium tracking-wider uppercase">
						Recent profiles
					</h2>
					<DropdownMenu>
						<DropdownMenuTrigger
							className="text-muted-foreground hover:text-foreground rounded-md p-1"
							aria-label="Add profile"
						>
							<Plus className="size-4" />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start" className="w-48">
							<DropdownMenuItem render={<Link to="/create-profile" />}>
								New profile
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => import_profiles()}>
								Import profiles
							</DropdownMenuItem>
							<DropdownMenuItem onClick={() => setImportOpen(true)}>
								Import modpack
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
				<ErrorBoundary
					fallback={
						<p className="text-destructive px-2.5 text-xs">
							Couldn't load profiles.
						</p>
					}
				>
					<Suspense fallback={null}>
						<RecentProfiles />
					</Suspense>
				</ErrorBoundary>
			</section>

			<div className="flex-1" />

			<DownloadCard />

			<div className="border-sidebar-border flex items-center gap-1 border-t pt-3">
				<AccountMenu />
				<Link
					to="/settings"
					aria-label="Settings"
					className="text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground rounded-lg p-2"
					activeProps={{ className: "text-foreground bg-sidebar-accent" }}
				>
					<Settings2 className="size-4.5" />
				</Link>
			</div>

			<ImportModpackDialog open={importOpen} onOpenChange={setImportOpen} />
		</nav>
	);
};
