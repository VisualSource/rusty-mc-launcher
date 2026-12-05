import type { VariantProps } from "class-variance-authority";
import { cn } from "cn";
import { DatabaseZap, Download, Play, StopCircle } from "lucide-react";
import { KEY_PROFILE } from "@/hooks/keys";
import { useIsRunning } from "@/hooks/useProcessState";
import useUser from "@/hooks/useUser";
import { launchGame, stop } from "@/lib/api/plugins/game";
import { queryClient } from "@/lib/api/queryClient";
import type { AuthenticationResultExtended } from "@/lib/auth/msal";
import type { Profile } from "@/lib/models/profiles";
import { toastAwaitProimse } from "@/lib/toast";
import { Button, type buttonVariants } from "./button";

type Props = VariantProps<typeof buttonVariants> &
	Omit<React.ComponentProps<"button">, "disabled"> & {
		profile: Pick<Profile, "id" | "state">;
		/** Icon only; pair with an aria-label. */
		compact?: boolean;
	};

const COMPACT_ICON = {
	UNINSTALLED: Download,
	INSTALLING: DatabaseZap,
	INSTALLED: Play,
} as const;

const DisplayState: React.FC<{
	isRunning: boolean;
	state: Profile["state"];
	compact?: boolean;
}> = ({ state, isRunning, compact }) => {
	if (compact) {
		if (isRunning) return <StopCircle />;
		const Icon = COMPACT_ICON[state as keyof typeof COMPACT_ICON];
		return Icon ? (
			<Icon className={cn({ "animate-pulse": state === "INSTALLING" })} />
		) : null;
	}
	switch (state) {
		case "UNINSTALLED":
			return (
				<span className="inline-flex items-center justify-center">
					<Download className="mr-1 h-5 w-5" /> Install
				</span>
			);
		case "INSTALLING":
			return (
				<span className="inline-flex animate-pulse items-center justify-center">
					<DatabaseZap className="mr-1 h-5 w-5 animate-bounce" /> Installing...
				</span>
			);
		case "INSTALLED":
			if (isRunning)
				return (
					<span className="inline-flex items-center justify-center">
						<StopCircle className="mr-1 h-5 w-5" /> Stop
					</span>
				);
			return (
				<span className="inline-flex items-center justify-center">
					<Play className="mr-1 h-5 w-5" /> Play
				</span>
			);
		default:
			return null;
	}
};

// outside the component: React Compiler can't lower `throw` inside try/catch
const toLaunchAuth = (result: AuthenticationResultExtended | null) => {
	if (!result) throw new Error("Failed to get token");
	const accessToken = result.tokens.mcAccessToken;
	if (!accessToken) throw new Error("Missing token");
	if (!result.account.name || !result.account.id || !result.account.xuid)
		throw new Error("Missing launch params");
	return {
		auth_access_token: accessToken,
		auth_player_name: result.account.name,
		auth_uuid: result.account.id,
		auth_xuid: result.account.xuid,
	};
};

const PlayButton: React.FC<Props> = ({
	profile,
	className,
	compact,
	...props
}) => {
	const { acquireToken } = useUser();
	const isRunning = useIsRunning(profile.id);

	return (
		<Button
			{...props}
			onClick={async () => {
				if (isRunning) {
					await stop(profile.id).catch((e) => {
						console.error(e);
					});
					return;
				}
				try {
					const auth = toLaunchAuth(
						(await acquireToken()) as AuthenticationResultExtended | null,
					);

					await toastAwaitProimse(
						launchGame({ ...auth, profile_id: profile.id }).then(() =>
							queryClient.invalidateQueries({
								queryKey: [KEY_PROFILE, profile.id],
							}),
						),
						{
							loading: "Starting Minecraft",
							success: {
								title: "Launched Minecraft",
							},
							error: "Failed to start",
						},
					);
				} catch (error) {
					console.error(error);
				}
			}}
			disabled={profile.state === "INSTALLING"}
			className={cn(
				"cursor-pointer",
				{
					"bg-secondary text-foreground hover:bg-secondary/80": isRunning,
					"text-primary": compact && !isRunning,
				},
				className,
			)}
		>
			<DisplayState
				state={profile.state}
				isRunning={isRunning}
				compact={compact}
			/>
		</Button>
	);
};

export default PlayButton;
