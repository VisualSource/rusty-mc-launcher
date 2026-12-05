import { useSuspenseQuery } from "@tanstack/react-query";
import { createLazyFileRoute } from "@tanstack/react-router";
import { join } from "@tauri-apps/api/path";
import { exists, readDir } from "@tauri-apps/plugin-fs";
import { error } from "@tauri-apps/plugin-log";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Loading } from "@/components/Loading";
import { Panel, SettingRow } from "@/components/settings/SettingRow";
import { Button } from "@/components/ui/button";
import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { queryClient } from "@/lib/api/queryClient";
import { getConfig, updateConfig } from "@/lib/models/settings";
import { checkForAppUpdate } from "@/lib/system/updateCheck";

const JavaJREForamt =
	/zulu(?<zulu>\d+\.\d+\.\d+)-ca-jre(?<jre>\d+\.\d+\.\d+)-(?<platform>\w+)/;

const OPTION_PATH_APP = "path.app";
const APLICATION_RUNTIMES_AND_VERSIONS = "APPLICATION_RUNTIMES_AND_VERSIONS";

export const Route = createLazyFileRoute("/_authenticated/settings/download")({
	component: DownloadSettings,
	pendingComponent: Loading,
});

const UpdateCheckBtn: React.FC = () => {
	const [isChecking, setIsChecking] = useState(false);

	return (
		<Button
			disabled={isChecking}
			variant="outline"
			onClick={() => {
				setIsChecking(true);
				checkForAppUpdate(true)
					.catch((e) => {
						if (e instanceof Error) error(e.message);
						console.error(e);
					})
					.finally(() => setIsChecking(false));
			}}
		>
			{isChecking ? (
				<span className="inline-flex items-center gap-2">
					Looking for updates <Loader2 className="animate-spin" />
				</span>
			) : (
				<span>Check for updates</span>
			)}
		</Button>
	);
};

const getVersions = async (runtimeDir: string) => {
	const dir = await join(runtimeDir, "versions");
	const doesExist = await exists(dir);
	if (!doesExist) return [];
	return readDir(dir);
};

const getInstalledJREs = async (runtimeDir: string) => {
	const dir = await join(runtimeDir, "java");
	const doesExist = await exists(dir);
	if (!doesExist) return [];

	const folders = await readDir(dir);

	const versions = [];
	for (const folder of folders) {
		const match = folder.name.match(JavaJREForamt);
		if (!match) {
			versions.push({ name: folder.name, folder: folder.name });
			continue;
		}

		const zuluBuild = match.groups?.zulu ?? "Unknown";
		const jre = match.groups?.jre ?? "Unknown";
		const platform = match.groups?.platform ?? "Unknown";

		versions.push({
			name: `Java ${jre} for ${platform}. (Zulu ${zuluBuild})`,
			folder: folder.name,
		});
	}

	return versions;
};

function DownloadSettings() {
	const { data } = useSuspenseQuery({
		queryKey: [APLICATION_RUNTIMES_AND_VERSIONS],
		queryFn: async () => {
			const path = await getConfig(OPTION_PATH_APP);
			if (!path) return { java: [], versions: [] };
			const runtime_dir = await join(path.value, "runtime");
			const [versions, java] = await Promise.all([
				getVersions(runtime_dir),
				getInstalledJREs(runtime_dir),
			]);

			return {
				java,
				versions,
			};
		},
	});
	const form = useForm<{ dir: string }>({
		async defaultValues() {
			const paths = await getConfig(OPTION_PATH_APP);
			const path = paths?.value;
			if (!path) throw new Error("Failed to get dir");
			return { dir: path };
		},
	});

	const onSubmit = async (state: { dir: string }) => {
		if (!(await exists(state.dir))) {
			form.setError("dir", {
				type: "validate",
				message: "The new path does not exist.",
			});
			return;
		}

		await updateConfig(OPTION_PATH_APP, state.dir);
		await queryClient.invalidateQueries({
			queryKey: [APLICATION_RUNTIMES_AND_VERSIONS],
		});
	};

	return (
		<>
			<Panel title="Launcher">
				<SettingRow
					title="Updates"
					description="Check GitHub for a newer launcher release."
				>
					<UpdateCheckBtn />
				</SettingRow>
				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="flex flex-col gap-3 px-4.5 py-4"
					>
						<FormField
							rules={{
								required: {
									message: "The app directory is required",
									value: true,
								},
							}}
							control={form.control}
							name="dir"
							render={({ field }) => (
								<FormItem>
									<FormLabel>App directory</FormLabel>
									<div className="flex gap-2">
										<FormControl>
											<Input
												{...field}
												placeholder="app directory"
												className="font-mono"
											/>
										</FormControl>
										<Button type="submit" variant="outline">
											Save
										</Button>
									</div>
									<FormDescription>
										Where profiles and game runtime files are stored.
									</FormDescription>
									<FormMessage />
								</FormItem>
							)}
						/>
					</form>
				</Form>
			</Panel>

			<Panel title="Minecraft versions">
				{data.versions.length ? (
					<ul className="scrollbar max-h-60 divide-y overflow-y-auto">
						{data.versions.map((version) => (
							<li
								className="px-4.5 py-2.5 font-mono text-[13px]"
								key={version.name}
							>
								{version.name}
							</li>
						))}
					</ul>
				) : (
					<p className="text-muted-foreground px-4.5 py-4 text-sm">
						No versions installed.
					</p>
				)}
			</Panel>

			<Panel title="Java runtimes">
				{data.java.length ? (
					<ul className="scrollbar max-h-60 divide-y overflow-y-auto">
						{data.java.map((version) => (
							<li
								className="px-4.5 py-2.5 font-mono text-[13px]"
								key={version.name}
							>
								{version.name}
							</li>
						))}
					</ul>
				) : (
					<p className="text-muted-foreground px-4.5 py-4 text-sm">
						No Java runtimes installed.
					</p>
				)}
			</Panel>
		</>
	);
}
