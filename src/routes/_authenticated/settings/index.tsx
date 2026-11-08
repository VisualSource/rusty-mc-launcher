import { getName, getTauriVersion, getVersion } from "@tauri-apps/api/app";
import { ErrorComponent, createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
	Form,
} from "@/components/ui/form";
import { Separator } from "@/components/ui/separator";
import { Loading } from "@/components/Loading";
import { ThemeControl } from "@/components/settings/ThemeGroup";
import { LightDarkControl } from "@/components/settings/LightDarkControl";

export const Route = createFileRoute("/_authenticated/settings/")({
	component: SystemSettings,
	pendingComponent: Loading,
	errorComponent: (error) => <ErrorComponent error={error} />,
});

function SystemSettings() {
	const form = useForm<{ theme: string }>({
		defaultValues: {
			theme: localStorage.getItem("theme") ?? "dark",
		},
	});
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
		<div className="space-y-6">
			<div>
				<h3 className="text-lg font-medium">System</h3>
				<p className="text-muted-foreground text-sm">
					General application settings.
				</p>
			</div>
			<Separator />
			<div className="space-y-4">
				<div>
					<h3 className="mb-4 text-lg font-medium">Appearance</h3>
					<Form {...form}>
						<form className="flex flex-col gap-2">
							<LightDarkControl />
							<ThemeControl />
						</form>
					</Form>
				</div>
				<div>
					<h3 className="mb-4 text-lg font-medium">
						Application specifications
					</h3>
					<table>
						<tbody>
							<tr>
								<td className="pr-4 text-left">App Name</td>
								<td className="text-muted-foreground">{data.name}</td>
							</tr>
							<tr>
								<td className="pr-4 text-left">App Version</td>
								<td className="text-muted-foreground">{data.version}</td>
							</tr>
							<tr>
								<td className="pr-4 text-left">Tauri Version</td>
								<td className="text-muted-foreground">{data.tauri}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</div>
	);
}
