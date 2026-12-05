import {
	copyProfile,
	deleteProfile,
	uninstallContentByFilename,
} from "@lib/api/plugins/content";
import { query, sqlValue } from "@lib/api/plugins/query";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ask } from "@tauri-apps/plugin-dialog";
import { debounce } from "es-toolkit/function";
import { Copy, FolderOpen, Trash2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { JVMArgForm } from "@/components/JVMArgForm";
import { Loading } from "@/components/Loading";
import { ProfileIcon } from "@/components/shell/ProfileIcon";
import { Panel, SettingRow } from "@/components/settings/SettingRow";
import CategorySelect from "@/components/library/content/profile/CategorySelector";
import { ProfileVersionSelector } from "@/components/library/content/profile/ProfileVersionSelector";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { CATEGORY_KEY, KEY_PROFILE } from "@/hooks/keys";
import { queryClient } from "@/lib/api/queryClient";
import { ContentItem } from "@/lib/models/content";
import { ContentType, QueueItem } from "@/lib/models/download_queue";
import type { Profile } from "@/lib/models/profiles";
import { openProfileFolder } from "@/lib/profile/openProfileFolder";
import { QueueItemState } from "@/lib/QueueItemState";
import { toastError, toastSuccess } from "@/lib/toast";
import { profileQueryOptions } from "../_profile.$id";

export const Route = createFileRoute(
	"/_authenticated/_layout/profile/_profile/$id/edit",
)({
	component: ProfileEdit,
	pendingComponent: Loading,
});

const onFormChange = debounce(async (og: Profile, profile: Profile) => {
	for (const key of Object.keys(og) as Array<keyof Profile>) {
		if (og[key] !== profile[key]) {
			if (key === "loader") {
				if (og[key] !== "vanilla" && profile[key] !== "vanilla") {
					const deleteMods = await ask(
						"Changing the loader may cause installed content to not work. Would you like to delete all installed mods?",
						{ title: "Loader Switch", kind: "warning" },
					);
					if (deleteMods) {
						const mods =
							await query`SELECT * FROM profile_content WHERE type = 'Mod' AND profile = ${og.id}`
								.as(ContentItem)
								.all();

						await Promise.allSettled(
							mods.map((e) =>
								uninstallContentByFilename(e.type, og.id, e.file_name),
							),
						);
					}
				}
				await QueueItem.insert({
					id: crypto.randomUUID(),
					display: true,
					priority: 1,
					display_name: `${profile.loader} ${profile.loader !== "vanilla" ? profile.loader_version : ""}`,
					icon: profile.icon ?? null,
					profile_id: profile.id,
					content_type: ContentType.Client,
					state: QueueItemState.PENDING,
					created: new Date().toISOString(),
					metadata: {
						version: profile.version,
						loader: profile.loader?.replace(
							/^\w/,
							profile.loader[0].toUpperCase(),
						),
						loader_version: profile.loader_version,
					},
				});
			}

			await query`UPDATE profiles SET ${sqlValue(key)} = ${profile[key]} WHERE id = ${og.id}`.run();
		}
	}
	await queryClient.invalidateQueries({ queryKey: [KEY_PROFILE, og.id] });
	await queryClient.invalidateQueries({ queryKey: [CATEGORY_KEY] });
}, 500);

function ProfileEdit() {
	const navigate = Route.useNavigate();
	const formRef = useRef<HTMLFormElement>(null);
	const params = Route.useParams();
	const profileQuery = useSuspenseQuery(profileQueryOptions(params.id));
	const form = useForm<Profile>({
		defaultValues: profileQuery.data,
	});

	const isModpack = (profileQuery.data.is_modpack?.length ?? 0) > 1;

	useEffect(() => {
		const callback = () => onFormChange(profileQuery.data, form.getValues());
		if (formRef.current) {
			formRef.current.addEventListener("change", callback);
		}
		return () => {
			formRef.current?.removeEventListener("change", callback);
		};
	}, [form.getValues, profileQuery.data]);

	return (
		<Form {...form}>
			<form
				ref={formRef}
				className="flex flex-wrap items-start gap-6"
				onSubmit={(ev) => ev.preventDefault()}
			>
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
												{...field}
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
												name={form.getValues("name")}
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
							<ProfileVersionSelector form={form} isModpack={isModpack} />
						</div>
					</Panel>

					<Panel title="Game">
						<div className="flex flex-wrap gap-4 p-4.5">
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
												value={field.value ?? ""}
												onChange={(ev) => field.onChange(ev.target.value)}
												placeholder="854"
											/>
										</FormControl>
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
												value={field.value ?? ""}
												onChange={(ev) => field.onChange(ev.target.value)}
												placeholder="480"
											/>
										</FormControl>
									</FormItem>
								)}
							/>
						</div>
					</Panel>

					<Panel title="Java">
						<div className="p-4.5">
							<FormField
								control={form.control}
								name="java_args"
								render={({ field }) => (
									<FormItem>
										<FormLabel>JVM arguments</FormLabel>
										<FormControl>
											<JVMArgForm controller={field} />
										</FormControl>
										<FormDescription>
											Passed to Java when the game starts.
										</FormDescription>
										<FormMessage />
									</FormItem>
								)}
							/>
						</div>
					</Panel>
					<p className="text-muted-foreground text-[13px]">
						Changes save automatically.
					</p>
				</div>

				<aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
					<Panel title="Collections">
						<div className="p-4">
							<CategorySelect profile={profileQuery.data.id} />
						</div>
					</Panel>

					<Panel title="Installation">
						<SettingRow title="Profile folder">
							<Button
								variant="outline"
								type="button"
								onClick={() => openProfileFolder(profileQuery.data.id)}
							>
								<FolderOpen /> Open
							</Button>
						</SettingRow>
						<SettingRow title="Duplicate profile">
							<Button
								variant="outline"
								type="button"
								onClick={async () => {
									try {
										const id = crypto.randomUUID();
										await copyProfile(profileQuery.data, id);
										toastSuccess({ title: "Profile duplicated" });
										navigate({ to: "/profile/$id", params: { id } });
									} catch (error) {
										console.error(error);
										toastError({
											title: "Copy failed",
											description: "Failed to copy profile",
											error: error as Error,
										});
									}
								}}
							>
								<Copy /> Duplicate
							</Button>
						</SettingRow>
						<SettingRow
							title="Delete profile"
							description="Removes the instance and everything in it from disk."
						>
							<AlertDialog>
								<AlertDialogTrigger
									render={<Button variant="destructive" type="button" />}
								>
									<Trash2 /> Delete
								</AlertDialogTrigger>
								<AlertDialogContent>
									<AlertDialogHeader>
										<AlertDialogTitle>
											Delete {profileQuery.data.name}?
										</AlertDialogTitle>
										<AlertDialogDescription>
											This permanently deletes the profile folder, including
											worlds, screenshots and mods. It can't be undone.
										</AlertDialogDescription>
									</AlertDialogHeader>
									<AlertDialogFooter>
										<AlertDialogCancel>Cancel</AlertDialogCancel>
										<AlertDialogAction
											variant="destructive"
											onClick={async () => {
												await deleteProfile(profileQuery.data.id);
												navigate({ to: "/" });
											}}
										>
											Delete profile
										</AlertDialogAction>
									</AlertDialogFooter>
								</AlertDialogContent>
							</AlertDialog>
						</SettingRow>
					</Panel>
				</aside>
			</form>
		</Form>
	);
}
