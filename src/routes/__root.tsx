import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import {
	createRootRouteWithContext,
	type ErrorComponentProps,
	Outlet,
	useNavigate,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import { onOpenUrl } from "@tauri-apps/plugin-deep-link";
import { relaunch } from "@tauri-apps/plugin-process";
import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";
import { AuthenticatedTemplate } from "@azure/msal-react";
import { ToastContainer } from "react-toastify";
import AskDialog from "@/components/dialog/AskDialog";
import { Button } from "@/components/ui/button";
import { AppSidebar } from "@/components/shell/AppSidebar";
import { TitleBar } from "@/components/shell/TitleBar";
import { TypographyH1 } from "@/components/ui/typography";
import type { AppContext } from "@/types";

const Index: React.FC = () => {
	const navigate = useNavigate();

	useEffect(() => {
		const listen = onOpenUrl((urls) => {
			const url = urls.at(0);
			if (!url?.startsWith("rmcl://curseforge/")) return;
			const id = url.replace("rmcl://curseforge/", "");

			navigate({
				to: "/workshop/curseforge/$id",
				params: {
					id,
				},
			});
		});

		return () => {
			listen
				.then((e) => e())
				.catch((e) => {
					console.error(e);
				});
		};
	}, [navigate]);

	return (
		<>
			<AuthenticatedTemplate>
				<AppSidebar />
			</AuthenticatedTemplate>
			<div className="flex min-w-0 flex-1 flex-col">
				<TitleBar />
				<main className="scrollbar flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
					<Outlet />
				</main>
			</div>
			<ToastContainer
				autoClose={5000}
				stacked
				draggable
				pauseOnHover
				closeOnClick
				position="bottom-right"
				theme="dark"
			/>
			<AskDialog />
			<ReactQueryDevtools />
			<TanStackRouterDevtools position="bottom-right" />
		</>
	);
};

const ErrorPage: React.FC<ErrorComponentProps> = ({ error }) => {
	return (
		<div className="flex h-full w-full flex-col items-center justify-center gap-4">
			<div className="flex flex-col items-center justify-center gap-4">
				<AlertTriangle className="h-20 w-20 text-red-500" />
				<TypographyH1 className="select-none">
					Something went very wrong
				</TypographyH1>
			</div>

			<Button variant="ghost" size="sm" onClick={() => relaunch()}>
				Restart
			</Button>

			<details className="h-14 w-96">
				<summary className="text-muted-foreground text-sm">Show Error</summary>

				<div className="rounded-lg border bg-zinc-800 p-2">
					<code className="text-sm text-red-500 italic">{error.message}</code>
				</div>
			</details>
		</div>
	);
};

export const Route = createRootRouteWithContext<AppContext>()({
	component: Index,
	errorComponent: ErrorPage,
});
