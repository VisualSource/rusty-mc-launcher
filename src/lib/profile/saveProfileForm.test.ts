import { createFormControl } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Profile } from "@/lib/models/profiles";

const db = vi.hoisted(() => ({ runs: [] as { sql: string; values: unknown[] }[] }));

vi.mock("@lib/api/plugins/query", () => ({
	sqlValue: (value: string) => value,
	query: (strings: TemplateStringsArray, ...values: unknown[]) => ({
		run: async () => {
			db.runs.push({ sql: strings.join("?"), values });
		},
		as: () => ({ all: async () => [] }),
	}),
}));
vi.mock("@tauri-apps/plugin-dialog", () => ({ ask: vi.fn(async () => false) }));
vi.mock("@lib/api/plugins/content", () => ({
	uninstallContentByFilename: vi.fn(),
}));
vi.mock("@/lib/api/queryClient", () => ({
	queryClient: { invalidateQueries: vi.fn(async () => {}) },
}));
vi.mock("@/lib/models/content", () => ({ ContentItem: class {} }));
vi.mock("@/lib/models/download_queue", () => ({
	ContentType: { Client: "Client" },
	QueueItem: { insert: vi.fn(async () => {}) },
}));

const { QueueItem } = await import("@/lib/models/download_queue");
const { watchProfileForm } = await import("./saveProfileForm");

const profile = {
	id: "8f6f2a4e-5b7e-4c39-9c39-5d6e1f0a2b3c",
	name: "Test",
	date_created: "2026-01-01",
	version: "1.21.4",
	loader: "fabric",
	loader_version: "0.16.10",
	last_played: null,
	icon: null,
	is_modpack: null,
	java_args: null,
	resolution_width: null,
	resolution_height: null,
	state: "INSTALLED",
} as unknown as Profile;

/** useForm mounts the form in an effect; reset() does the same outside React. */
function mountedForm() {
	const form = createFormControl<Profile>({ defaultValues: profile });
	form.reset(profile);
	return form;
}

beforeEach(() => {
	vi.useFakeTimers();
	db.runs.length = 0;
	vi.mocked(QueueItem.insert).mockClear();
});
afterEach(() => {
	vi.useRealTimers();
});

describe("profile settings autosave", () => {
	test("switching the loader to vanilla saves it and queues the client", async () => {
		const form = mountedForm();
		const stop = watchProfileForm(form, profile);

		form.setValue("loader", "vanilla");
		form.setValue("loader_version", null);
		await vi.runAllTimersAsync();

		await vi.waitFor(() =>
			expect(db.runs).toContainEqual({
				sql: "UPDATE profiles SET ? = ? WHERE id = ?",
				values: ["loader", "vanilla", profile.id],
			}),
		);
		expect(QueueItem.insert).toHaveBeenCalledOnce();
		stop();
	});

	test("nothing is written when no field changed", async () => {
		const form = mountedForm();
		const stop = watchProfileForm(form, profile);

		form.setValue("name", profile.name);
		await vi.runAllTimersAsync();

		expect(db.runs).toEqual([]);
		stop();
	});
});
