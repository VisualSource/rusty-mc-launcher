import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import { formatDistanceToNow } from "date-fns/formatDistanceToNow";
import { ProfileIcon } from "@/components/shell/ProfileIcon";
import PlayButton from "@/components/ui/play";
import type { Profile } from "@/lib/models/profiles";

const STATE_LABEL: Record<Profile["state"], string> = {
	INSTALLED: "Ready",
	INSTALLING: "Installing",
	UNINSTALLED: "Not installed",
	ERRORED: "Install failed",
	UNKNOWN: "Unknown",
};

const STATE_CLASS: Partial<Record<Profile["state"], string>> = {
	INSTALLING: "text-primary",
	ERRORED: "text-destructive",
	UNINSTALLED: "text-warning",
};

export const lastPlayedLabel = (lastPlayed: string | null) =>
	lastPlayed
		? `Played ${formatDistanceToNow(lastPlayed, { addSuffix: true })}`
		: "Never played";

export const ProfileCard: React.FC<{
	profile: Profile;
	className?: string;
}> = ({ profile, className }) => (
	<article
		className={cn(
			"bg-card hover:border-input relative flex flex-col gap-3 rounded-xl border p-3.5 transition-colors",
			className,
		)}
	>
		<div className="flex items-center gap-3">
			<ProfileIcon
				name={profile.name}
				icon={profile.icon}
				className="size-11 rounded-lg after:rounded-lg"
			/>
			<div className="flex min-w-0 flex-1 flex-col">
				<Link
					to="/profile/$id"
					params={{ id: profile.id }}
					className="truncate text-sm font-medium after:absolute after:inset-0"
				>
					{profile.name}
				</Link>
				<span className="text-muted-foreground font-mono text-xs capitalize">
					{profile.loader} · {profile.version}
				</span>
			</div>
			<PlayButton
				profile={profile}
				compact
				size="icon"
				variant="outline"
				className="relative z-10"
				aria-label={`Play ${profile.name}`}
			/>
		</div>
		<div className="text-muted-foreground flex justify-between text-xs">
			<span>{lastPlayedLabel(profile.last_played)}</span>
			<span className={STATE_CLASS[profile.state]}>
				{STATE_LABEL[profile.state]}
			</span>
		</div>
	</article>
);
