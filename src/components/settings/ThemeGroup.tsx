import { useQuery, useQueryClient } from "@tanstack/react-query";
import { error } from "@tauri-apps/plugin-log";
import { openPath } from "@tauri-apps/plugin-opener";
import { Folder, RefreshCcw } from "lucide-react";
import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { getThemesDirectory, initThemes } from "@/lib/api/themes";
import { Loading } from "../Loading";
import { Button } from "../ui/button";
import { RadioGroup } from "../ui/radio-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";
import { EXTERNAL_THEMES_KEY, ExternalThemes } from "./ExternalThemes";
import { Theme } from "./Theme";

export const ThemeControl: React.FC = () => {
	const queryClient = useQueryClient();
	const { data: currentTheme } = useQuery({
		queryKey: ["theme"],
		queryFn: () => localStorage.getItem("theme") ?? "default",
		initialData: "default",
	});

	return (
		<div className="flex flex-col gap-4 px-4.5 py-4">
			<div className="flex flex-wrap items-center gap-4">
				<div className="flex min-w-60 flex-1 flex-col gap-0.5">
					<span className="text-sm font-medium">Theme</span>
					<span className="text-muted-foreground text-[13px]">
						Built-in themes, plus any CSS themes in your themes folder.
					</span>
				</div>
				<div className="flex gap-2">
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									type="button"
									variant="outline"
									size="icon"
									aria-label="Open themes folder"
									onClick={() =>
										getThemesDirectory()
											.then((e) => openPath(e))
											.catch((err) => error((err as Error).message))
									}
								/>
							}
						>
							<Folder />
						</TooltipTrigger>
						<TooltipContent>Open themes folder</TooltipContent>
					</Tooltip>
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									type="button"
									variant="outline"
									size="icon"
									aria-label="Reload themes"
									onClick={async () => {
										await initThemes();
										await queryClient.invalidateQueries({
											queryKey: EXTERNAL_THEMES_KEY,
										});
									}}
								/>
							}
						>
							<RefreshCcw />
						</TooltipTrigger>
						<TooltipContent>Reload themes</TooltipContent>
					</Tooltip>
				</div>
			</div>
			<RadioGroup
				aria-label="Theme"
				onValueChange={(value) => {
					const htmlDoc = document.querySelector("html");
					htmlDoc?.setAttribute("data-theme", value as string);
					localStorage.setItem("theme", value as string);
					queryClient.invalidateQueries({ queryKey: ["theme"] });
				}}
				defaultValue={currentTheme}
				className="flex flex-wrap gap-3"
			>
				<Theme currentValue={currentTheme} value="default" title="Default" />
				<Theme currentValue={currentTheme} value="t3-chat" title="T3 Chat" />
				<ErrorBoundary
					fallback={
						<p className="text-destructive text-[13px]">
							Failed to load external themes
						</p>
					}
				>
					<Suspense fallback={<Loading />}>
						<ExternalThemes current={currentTheme} />
					</Suspense>
				</ErrorBoundary>
			</RadioGroup>
		</div>
	);
};
