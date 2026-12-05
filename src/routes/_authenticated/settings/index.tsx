import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, ErrorComponent } from "@tanstack/react-router";
import { getName, getTauriVersion, getVersion } from "@tauri-apps/api/app";
import { Loading } from "@/components/Loading";
import { LightDarkControl } from "@/components/settings/LightDarkControl";
import { Panel, SettingRow } from "@/components/settings/SettingRow";
import { ThemeControl } from "@/components/settings/ThemeGroup";

export const Route = createFileRoute("/_authenticated/settings/")({
	component: SystemSettings,
	pendingComponent: Loading,
	errorComponent: (error) => <ErrorComponent error={error} />,
});

function SystemSettings() {
	const { data } = useSuspenseQuery({
		queryKey: ["APPLICATION_DATA"],
		queryFn: async () => {
			const [name, tauri, version] = await Promise.all([
				getName(),
				getTauriVersion(),
				getVersion(),
			]);
			return {
				name,
				tauri,
				version,
			};
		},
	});

	return (
		<>
			<Panel title="Appearance">
				<LightDarkControl />
				<ThemeControl />
			</Panel>
			<Panel title="About">
				<SettingRow title="Application">
					<span className="text-muted-foreground font-mono text-xs">
						{data.name} {data.version}
					</span>
				</SettingRow>
				<SettingRow title="Tauri">
					<span className="text-muted-foreground font-mono text-xs">
						{data.tauri}
					</span>
				</SettingRow>
			</Panel>
		</>
	);
}
