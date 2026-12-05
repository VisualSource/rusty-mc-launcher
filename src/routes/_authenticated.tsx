import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import { createFileRoute, Link, Outlet, useLocation } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import useUser from "@/hooks/useUser";
import bg from "../images/background.png";

const SignIn: React.FC<{ starting: boolean }> = ({ starting }) => {
	const { login } = useUser();

	return (
		<div className="flex h-full flex-wrap">
			<section className="bg-sidebar border-sidebar-border relative flex flex-[1_1_520px] flex-col justify-between overflow-hidden border-r p-14">
				<img
					src={bg}
					alt=""
					className="absolute inset-0 h-full w-full object-cover opacity-15"
				/>
				<div className="relative flex items-center gap-2.5">
					<span className="bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-lg font-mono font-semibold">
						R
					</span>
					<span className="font-semibold">Rusty Launcher</span>
				</div>
				<div className="relative flex max-w-md flex-col gap-4">
					<h1 className="text-5xl leading-tight font-semibold tracking-tight">
						Every profile, mod and modpack in one place.
					</h1>
					<p className="text-muted-foreground text-base leading-relaxed">
						Fabric, Forge, NeoForge and Quilt profiles. Mods from Modrinth and
						CurseForge. Java runtimes handled for you.
					</p>
				</div>
				<span />
			</section>

			<section className="flex flex-[1_1_520px] items-center justify-center p-10">
				{starting ? (
					<div
						role="status"
						className="bg-card flex w-96 items-center gap-4 rounded-xl border p-4"
					>
						<Loader2 className="text-primary size-5 animate-spin" />
						<span className="flex flex-col">
							<span className="text-sm font-medium">Loading profile…</span>
							<span className="text-muted-foreground text-xs">
								Refreshing your Microsoft session
							</span>
						</span>
					</div>
				) : (
					<div className="flex w-96 flex-col gap-5">
						<div className="flex flex-col gap-1.5">
							<h2 className="text-2xl font-semibold">Sign in to play</h2>
							<p className="text-muted-foreground text-sm">
								Use the Microsoft account that owns Minecraft: Java Edition.
							</p>
						</div>
						<Button
							className="h-12 text-[15px]"
							onClick={() => login().catch((e) => console.error(e))}
						>
							Sign in with Microsoft
						</Button>
						<div className="text-muted-foreground flex items-center gap-3 text-xs">
							<span className="bg-border h-px flex-1" />
							or
							<span className="bg-border h-px flex-1" />
						</div>
						<div className="flex gap-2.5">
							<Button
								variant="outline"
								className="h-11 flex-1"
								render={<Link to="/settings" />}
								nativeButton={false}
							>
								Settings
							</Button>
							<Button
								variant="outline"
								className="h-11 flex-1"
								render={<Link to="/patch-notes" />}
								nativeButton={false}
							>
								Patch notes
							</Button>
						</div>
					</div>
				)}
			</section>
		</div>
	);
};

export const Route = createFileRoute("/_authenticated")({
	component: () => {
		const location = useLocation();
		const isAuth = useIsAuthenticated();
		const msal = useMsal();

		if (
			location.pathname.startsWith("/settings") ||
			location.pathname.startsWith("/patch-notes")
		) {
			return <Outlet />;
		}

		if (msal.inProgress === "startup") return <SignIn starting />;
		if (!isAuth) return <SignIn starting={false} />;

		return <Outlet />;
	},
});
