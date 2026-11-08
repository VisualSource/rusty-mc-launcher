import { createFileRoute, Outlet, useLocation } from "@tanstack/react-router";
import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import { Loader2 } from "lucide-react";
import bg from "../images/background.png";
import { TypographyH4 } from "@/components/ui/typography";

export const Route = createFileRoute("/_authenticated")({
	component: () => {
		const location = useLocation();
		const isAuth = useIsAuthenticated();
		const masl = useMsal();

		if (
			location.pathname.startsWith("/settings") ||
			location.pathname.startsWith("/patch-notes")
		) {
			return <Outlet />;
		}

		if (masl.inProgress === "startup") {
			return (
				<div className="bg-accent relative flex h-full w-full items-center justify-center">
					<img
						src={bg}
						alt="tricky-trials"
						className="h-full w-full object-fill"
					/>
					<div className="absolute flex h-full w-full items-center justify-center gap-2">
						<div className="bg-accent/90 flex flex-col items-center gap-4 rounded-lg px-8 py-4 shadow-lg">
							<span className="animate-spin">
								<Loader2 className="h-8 w-8" />
							</span>
							<TypographyH4>Loading Profile...</TypographyH4>
						</div>
					</div>
				</div>
			);
		}
		if (!isAuth) {
			return (
				<div className="bg-accent relative flex h-full w-full items-center justify-center">
					<img
						src={bg}
						alt="tricky-trials"
						className="h-full w-full object-center"
					/>
				</div>
			);
		}

		return <Outlet />;
	},
});
