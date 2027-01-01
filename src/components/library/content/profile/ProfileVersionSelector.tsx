import { cn } from "cn";
import { BadgeHelp } from "lucide-react";
import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import {
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { VersionSelector } from "@/components/ui/VersionSelector";
import type { Profile } from "@/lib/models/profiles";
import { LoaderVersionSelector } from "./LoaderVersionSelector";

export const ProfileVersionSelector: React.FC<{
	isModpack: boolean;
	form: UseFormReturn<Profile>;
}> = ({ form, isModpack }) => {
	const [showSnapshots, setShowSnapshots] = useState(false);
	// without a loader version the installer takes the newest one
	const clearLoaderVersion = () => form.setValue("loader_version", null);

	return (
		<>
			{isModpack ? (
				<Alert>
					<BadgeHelp className="h-4 w-4" />
					<AlertTitle>Settings Restricted</AlertTitle>
					<AlertDescription>
						Some game settings have been restricted due to this being a modpack.
					</AlertDescription>
				</Alert>
			) : null}
			<div
				className={cn("flex flex-col space-y-2", isModpack && "opacity-40")}
				inert={isModpack ? true : undefined}
			>
				<FormField
					disabled={isModpack}
					control={form.control}
					name="version"
					render={({ field }) => (
						<FormItem className="flex flex-col">
							<FormLabel>Minecraft Version</FormLabel>
							<FormControl className="w-full">
								<div className="flex w-full flex-col space-y-2">
									<VersionSelector
										disabled={field.disabled}
										onChange={(version) => {
											field.onChange(version);
											// forge and neoforge builds are tied to one game version
											const loader = form.getValues("loader");
											if (loader === "forge" || loader === "neoforge")
												clearLoaderVersion();
										}}
										defaultValue={field.value}
										type={showSnapshots ? "both" : "release"}
									/>
									<div className="flex items-center justify-between">
										<FormDescription>The version of the game.</FormDescription>
										<div className="flex items-center justify-end gap-2">
											<Checkbox
												disabled={isModpack}
												checked={showSnapshots}
												onCheckedChange={(e) => setShowSnapshots(e as boolean)}
											/>
											<Label>Show Snapshots</Label>
										</div>
									</div>
								</div>
							</FormControl>
							<FormMessage />
						</FormItem>
					)}
				/>

				<FormField
					disabled={isModpack}
					control={form.control}
					name="loader"
					rules={{ required: { message: "A loader is required", value: true } }}
					render={({ field }) => (
						<FormItem>
							<FormLabel>Mod Loader</FormLabel>
							<FormControl>
								<Select
									items={{
										vanilla: "Vanilla",
										fabric: "Fabric",
										quilt: "Quilt",
										forge: "Forge",
										neoforge: "NeoForge",
									}}
									disabled={field.disabled}
									value={field.value}
									onValueChange={(loader) => {
										if (loader === field.value) return;
										field.onChange(loader);
										clearLoaderVersion();
									}}
								>
									<SelectTrigger className="w-full">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="vanilla">Vanilla</SelectItem>
										<SelectItem value="fabric">Fabric</SelectItem>
										<SelectItem value="quilt">Quilt</SelectItem>
										<SelectItem value="forge">Forge</SelectItem>
										<SelectItem value="neoforge">NeoForge</SelectItem>
									</SelectContent>
								</Select>
							</FormControl>
							<FormDescription>
								The loader that will be used to load mods. Note: vanilla does
								not support loading mods.
							</FormDescription>
							<FormMessage />
						</FormItem>
					)}
				/>

				<LoaderVersionSelector
					disabled={isModpack}
					form={form}
					stable={showSnapshots}
				/>
			</div>
		</>
	);
};
