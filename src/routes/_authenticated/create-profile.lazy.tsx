import {
	Form,
	FormControl,
	FormDescription,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from "@component/ui/form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createProfile } from "@lib/api/plugins/content";
import { Profile } from "@lib/models/profiles";
import { createLazyFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { error } from "@tauri-apps/plugin-log";
import { Suspense } from "react";
import { useForm, useWatch } from "react-hook-form";
import { JVMArgForm } from "@/components/JVMArgForm";
import { CopyProfileOptions } from "@/components/library/CopyProfileOptions";
import { ProfileVersionSelector } from "@/components/library/content/profile/ProfileVersionSelector";
import { Panel } from "@/components/settings/SettingRow";
import { ProfileIcon } from "@/components/shell/ProfileIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORY_KEY } from "@/hooks/keys";
import { queryClient } from "@/lib/api/queryClient";
import { UNCATEGORIZEDP_GUID } from "@/lib/models/categories";
import { toastError } from "@/lib/toast";

export const Route = createLazyFileRoute("/_authenticated/create-profile")({
	component: CreateProfile,
});

const resolver = zodResolver(Profile.schema);

// outside the component: React Compiler can't lower `throw` inside try/catch
async function resolveVersion(version: string) {
	if (version !== "latest-release") return version;
	const data = (await fetch(
		"https://launchermeta.mojang.com/mc/game/version_manifest_v2.json",
	).then((e) => e.json())) as { latest?: { release?: string } };
	if (!data.latest?.release)
		throw new Error("Was unable to get latest-release");
	return data.latest.release;
}

function CreateProfile() {
	const navigate = useNavigate();
	const form = useForm({
		resolver,
		defaultValues: {
			id: crypto.randomUUID(),
			name: "New Profile",
			version: "latest-release",
			loader: "vanilla",
			java_args:
				"-Xmx4G -XX:+UnlockExperimentalVMOptions -XX:+UseG1GC -XX:G1NewSizePercent=20 -XX:G1ReservePercent=20 -XX:MaxGCPauseMillis=50 -XX:G1HeapRegionSize=32M",
			date_created: new Date().toISOString(),
		},
	});

	const onSubmit = async (ev: Profile & { copyOptions?: string }) => {
		try {
			ev.version = await resolveVersion(ev.version);

			await createProfile(ev, ev.copyOptions);

			await queryClient.invalidateQueries({
				queryKey: [CATEGORY_KEY, UNCATEGORIZEDP_GUID],
			});

			await navigate({
				to: "/profile/$id",
				params: {
					id: ev.id,
				},
			});
		} catch (err) {
			toastError({
				error: err as Error,
				title: "Failed to create profile",
			});
			error((err as Error).message, { file: "/create-profile.lazy", line: 83 });
			console.error(err);
		}
	};

	const [name, version, loader, icon] = useWatch({
		control: form.control,
		name: ["name", "version", "loader", "icon"],
	});
	const busy = form.formState.isLoading || form.formState.isSubmitting;

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className="flex flex-col gap-6 px-8 pt-4 pb-10"
			>
				<header className="flex flex-wrap items-center gap-3">
					<div className="flex flex-1 flex-col gap-1">
						<Link
							to="/"
							className="text-muted-foreground hover:text-foreground text-xs"
						>
							Library /
						</Link>
						<h1 className="text-2xl font-semibold">New profile</h1>
					</div>
					<Button
						variant="outline"
						className="h-10 px-4"
						render={<Link to="/" />}
						nativeButton={false}
					>
						Cancel
					</Button>
					<Button className="h-10 px-5" disabled={busy} type="submit">
						{form.formState.isSubmitting ? "Creating…" : "Create and install"}
					</Button>
				</header>

				<div className="flex flex-wrap items-start gap-6">
					<div className="flex min-w-0 flex-[2_1_520px] flex-col gap-6">
						<Panel title="Profile">
							<div className="flex flex-col gap-4 p-4.5">
								<FormField
									control={form.control}
									name="name"
									render={({ field }) => (
										<FormItem>
											<FormLabel>Profile name</FormLabel>
											<FormControl>
												<Input
													autoComplete="off"
													placeholder="Minecraft 1.21"
													value={field.value}
													onChange={(e) => field.onChange(e.target.value)}
												/>
											</FormControl>
											<FormMessage />
										</FormItem>
									)}
								/>
								<FormField
									name="icon"
									control={form.control}
									render={({ field }) => (
										<FormItem>
											<FormLabel>Icon URL</FormLabel>
											<div className="flex items-center gap-3">
												<ProfileIcon
													name={name}
													icon={field.value}
													className="size-9"
												/>
												<FormControl>
													<Input
														placeholder="https://…/icon.png"
														value={field.value ?? ""}
														onChange={field.onChange}
													/>
												</FormControl>
											</div>
											<FormMessage />
										</FormItem>
									)}
								/>
								<ProfileVersionSelector form={form} />
							</div>
						</Panel>

						<Panel title="Game">
							<div className="flex flex-col gap-4 p-4.5">
								<div className="flex flex-wrap gap-4">
									<FormField
										name="resolution_width"
										control={form.control}
										render={({ field }) => (
											<FormItem className="flex-[1_1_160px]">
												<FormLabel>Window width</FormLabel>
												<FormControl>
													<Input
														inputMode="numeric"
														className="font-mono"
														placeholder="854"
														value={field.value ?? ""}
														onChange={(e) => field.onChange(e.target.value)}
													/>
												</FormControl>
												<FormMessage />
											</FormItem>
										)}
									/>
									<FormField
										name="resolution_height"
										control={form.control}
										render={({ field }) => (
											<FormItem className="flex-[1_1_160px]">
												<FormLabel>Window height</FormLabel>
												<FormControl>
													<Input
														inputMode="numeric"
														className="font-mono"
														placeholder="480"
														value={field.value ?? ""}
														onChange={(e) => field.onChange(e.target.value)}
													/>
												</FormControl>
												<FormMessage />
											</FormItem>
										)}
									/>
								</div>
								<CopyProfileOptions form={form} />
							</div>
						</Panel>

						<details className="bg-card group rounded-xl border">
							<summary className="cursor-pointer px-4.5 py-4 text-[15px] font-semibold">
								Advanced · Java
							</summary>
							<div className="border-t p-4.5">
								<FormField
									control={form.control}
									name="java_args"
									render={({ field }) => (
										<FormItem>
											<FormLabel>JVM arguments</FormLabel>
											<FormControl>
												<Suspense>
													<JVMArgForm controller={field} />
												</Suspense>
											</FormControl>
											<FormDescription>
												Passed to Java when the game starts.
											</FormDescription>
											<FormMessage />
										</FormItem>
									)}
								/>
							</div>
						</details>
					</div>

					<aside className="bg-sidebar flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-xl border p-5">
						<span className="text-muted-foreground text-[11px] tracking-wider uppercase">
							Summary
						</span>
						<div className="flex items-center gap-3">
							<ProfileIcon
								name={name}
								icon={icon}
								className="size-11 rounded-lg after:rounded-lg"
							/>
							<span className="flex min-w-0 flex-col">
								<span className="truncate font-medium">
									{name || "Untitled"}
								</span>
								<span className="text-muted-foreground font-mono text-xs capitalize">
									{loader} ·{" "}
									{version === "latest-release" ? "latest release" : version}
								</span>
							</span>
						</div>
						<p className="text-muted-foreground text-xs leading-relaxed">
							Creating the profile queues the game files and the right Java
							runtime. You can follow the install in Downloads.
						</p>
					</aside>
				</div>
			</form>
		</Form>
	);
}
