import { downloadDir } from "@tauri-apps/api/path";
import { open as openFile } from "@tauri-apps/plugin-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { KEY_DOWNLOAD_QUEUE } from "@/hooks/keys";
import { queryClient } from "@/lib/api/queryClient";
import { QueueItem } from "@/lib/models/download_queue";
import { QueueItemState } from "@/lib/QueueItemState";

type Source = "modrinth" | "curseforge";

const SOURCES = {
	modrinth: {
		label: "Modrinth",
		hint: ".mrpack file",
		queue: { name: "MrPack($PACK_PATH)", type: "Modpack" },
		dialog: {
			title: "Import Mrpack",
			filters: [{ name: "Mrpack", extensions: ["mrpack"] }],
		},
	},
	curseforge: {
		label: "CurseForge",
		hint: ".zip export",
		queue: {
			name: "Curseforge Modpack ($PACK_PATH)",
			type: "CurseforgeModpack",
		},
		dialog: {
			title: "Import Modpack",
			filters: [{ name: "Zip", extensions: ["zip"] }],
		},
	},
} as const;

async function importModpack(source: Source) {
	const display = SOURCES[source];
	const result = await openFile({
		multiple: false,
		defaultPath: await downloadDir(),
		title: display.dialog.title,
		filters: display.dialog.filters.map((f) => ({
			name: f.name,
			extensions: [...f.extensions],
		})),
	});
	if (!result || Array.isArray(result)) return;

	const profile_id = crypto.randomUUID();
	await QueueItem.insert({
		id: crypto.randomUUID(),
		display: true,
		priority: 0,
		display_name: display.queue.name.replace("$PACK_PATH", result),
		icon: null,
		profile_id,
		created: new Date().toISOString(),
		content_type: display.queue.type,
		state: "PENDING",
		metadata: {
			content_type: "Modpack",
			profile: profile_id,
			files: [
				{
					sha1: "UNKNOWN",
					url: result,
					version: "UNKNOWN",
					filename: "UNKOWN",
					id: "UNKOWN",
				},
			],
		},
	});
	await queryClient.invalidateQueries({
		queryKey: [KEY_DOWNLOAD_QUEUE, QueueItemState.PENDING],
	});
}

export const ImportModpackDialog: React.FC<{
	open: boolean;
	onOpenChange: (open: boolean) => void;
}> = ({ open, onOpenChange }) => {
	const [source, setSource] = useState<Source>("modrinth");

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent>
				<form
					className="space-y-5"
					onSubmit={(ev) => {
						ev.preventDefault();
						onOpenChange(false);
						importModpack(source).catch((e) => console.error(e));
					}}
				>
					<DialogHeader>
						<DialogTitle>Import modpack</DialogTitle>
						<DialogDescription>
							Pick where the modpack file came from, then choose the file.
						</DialogDescription>
					</DialogHeader>
					<RadioGroup
						value={source}
						onValueChange={(value) => setSource(value as Source)}
						className="grid grid-cols-2 gap-3"
					>
						{(Object.keys(SOURCES) as Source[]).map((key) => (
							// biome-ignore lint/a11y/noLabelWithoutControl: the radio item inside is the control
							<label
								key={key}
								className="bg-card has-data-checked:border-primary has-data-checked:bg-accent flex cursor-pointer items-center gap-3 rounded-lg border p-4"
							>
								<RadioGroupItem value={key} />
								<span className="flex flex-col">
									<span className="font-medium">{SOURCES[key].label}</span>
									<span className="text-muted-foreground text-xs">
										{SOURCES[key].hint}
									</span>
								</span>
							</label>
						))}
					</RadioGroup>
					<DialogFooter>
						<Button type="submit">Choose file</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
};
