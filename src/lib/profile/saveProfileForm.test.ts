import { createFormControl } from "react-hook-form";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { Profile } from "@/lib/models/profiles";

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
function mountedForm(values = profile) {
	const form = createFormControl<Profile>({ defaultValues: values });
	form.reset(values);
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

	test.each([
		["version", "1.21.5"],
		["loader_version", "0.16.14"],
	] as const)("changing the %s saves it and queues the client", async (key, value) => {
		// an instance, like the one the page gets from the database
		const og = new Profile(profile);
		const form = mountedForm(og);
		const stop = watchProfileForm(form, og);

		form.setValue(key, value);
		await vi.runAllTimersAsync();

		await vi.waitFor(() => expect(QueueItem.insert).toHaveBeenCalledOnce());
		expect(db.runs).toEqual([
			{
				sql: "UPDATE profiles SET ? = ? WHERE id = ?",
				values: [key, value, profile.id],
			},
		]);
		expect(vi.mocked(QueueItem.insert).mock.lastCall?.[0]).toMatchObject({
			profile_id: profile.id,
			metadata: {
				version: "1.21.4",
				loader: "Fabric",
				loader_version: "0.16.10",
				[key]: value,
			},
		});
		stop();
	});

	test("a loader version cleared for the new game version is saved", async () => {
		const og = new Profile({
			...profile,
			loader: "forge",
			loader_version: "54.1.0",
		});
		const form = mountedForm(og);
		const stop = watchProfileForm(form, og);

		form.setValue("version", "1.21.5");
		form.setValue("loader_version", null);
		await vi.runAllTimersAsync();

		await vi.waitFor(() => expect(QueueItem.insert).toHaveBeenCalledOnce());
		expect(db.runs.map((e) => e.values)).toEqual([
			["version", "1.21.5", profile.id],
			["loader_version", null, profile.id],
		]);
		expect(vi.mocked(QueueItem.insert).mock.lastCall?.[0]).toMatchObject({
			metadata: { version: "1.21.5", loader: "Forge", loader_version: null },
		});
		stop();
	});

	test("what the installer wrote since the page was opened is kept", async () => {
		const form = mountedForm({
			...profile,
			loader_version: null,
			state: "INSTALLING",
		});
		const stop = watchProfileForm(form, profile);

		form.setValue("name", "Renamed");
		await vi.runAllTimersAsync();

		await vi.waitFor(() =>
			expect(db.runs).toEqual([
				{
					sql: "UPDATE profiles SET ? = ? WHERE id = ?",
					values: ["name", "Renamed", profile.id],
				},
			]),
		);
		expect(QueueItem.insert).not.toHaveBeenCalled();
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
