import { useMutation } from "@tanstack/react-query";
import { createLazyFileRoute, ErrorComponent } from "@tanstack/react-router";
import { convertFileSrc } from "@tauri-apps/api/core";
import { downloadDir } from "@tauri-apps/api/path";
import { open } from "@tauri-apps/plugin-dialog";
import { error } from "@tauri-apps/plugin-log";
import { cn } from "cn";
import { Plus } from "lucide-react";
import { memo, useEffect, useReducer, useRef } from "react";
import { IdleAnimation, SkinViewer } from "skinview3d";
import { Loading } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import useUser from "@/hooks/useUser";
import { setCape, uploadSkin } from "@/lib/api/minecraft/skinUpload";
import { query } from "@/lib/api/plugins/query";
import type { AuthenticationResultExtended } from "@/lib/auth/msal";
import type { Skin } from "@/lib/models/account";
import { toastAwaitProimse } from "@/lib/toast";

type Content = {
	isReady: boolean;
	activeSkinId?: string;
	activeCapeId?: string;
	variant: Skin["variant"];
};

type Action =
	| { type: "SET_VARIANT"; value: Skin["variant"] }
	| { type: "SET_SKIN"; id: string }
	| { type: "SET_CAPE"; id?: string }
	| { type: "ADD_SKIN"; url: string }
	| {
			type: "INIT";
			activeSkinId?: string;
			activeCapeId?: string;
			variant: Skin["variant"];
	  };

const DEFAULT_NAMES = [
	"X-Steve",
	"X-Alex",
	"X-Ari",
	"X-Efe",
	"X-Kai",
	"X-Makena",
	"X-Noor",
	"X-Sunny",
	"X-Zuri",
] as const;

const reducer = (state: Content, payload: Action) => {
	switch (payload.type) {
		case "INIT":
			return {
				isReady: true,
				activeCapeId: payload.activeCapeId,
				activeSkinId: payload.activeSkinId,
				variant: payload.variant,
			} as Content;
		case "SET_VARIANT":
			return {
				...state,
				variant: payload.value,
			} as Content;
		case "SET_CAPE": {
			return {
				...state,
				activeCapeId: payload.id,
			} as Content;
		}
		case "SET_SKIN": {
			return {
				...state,
				activeSkinId: payload.id,
			} as Content;
		}
		case "ADD_SKIN": {
			return {
				...state,
				activeSkinId: payload.url,
			};
		}
		default:
			return state;
	}
};

const DisplayItem = memo(
	({
		cape,
		skin,
		active,
		onClick,
	}: {
		onClick: () => void;
		active: boolean;
		skin?: string;
		cape?: string;
	}) => {
		const target = useRef<HTMLCanvasElement>(null);
		const viewer = useRef<SkinViewer | undefined>(undefined);

		useEffect(() => {
			if (target.current) {
				viewer.current = new SkinViewer({
					canvas: target.current,
					enableControls: false,
					cape,
					width: 125,
					height: 125,
					skin,
				});
			}
			return () => {
				viewer.current?.dispose();
			};
		}, [skin, cape]);

		return (
			<button
				type="button"
				onClick={onClick}
				aria-pressed={active}
				className={cn(
					"bg-card hover:border-muted-foreground/40 flex items-center justify-center rounded-xl border transition-colors",
					{ "border-primary bg-accent": active },
				)}
			>
				<canvas
					className="aspect-square"
					width={150}
					height={150}
					ref={target}
				/>
			</button>
		);
	},
);
DisplayItem.displayName = "SkinViewer";

const MinecraftSkinControl: React.FC = memo(() => {
	const target = useRef<HTMLCanvasElement>(null);
	const viewer = useRef<SkinViewer | undefined>(undefined);
	const { account, isLoading, acquireToken } = useUser();
	const [content, dispatch] = useReducer(reducer, {
		isReady: false,
		variant: "SLIM",
	});

	const mutation = useMutation({
		async onSuccess(data) {
			if (!data) return;
			await query`UPDATE accounts SET capes = ${JSON.stringify(data.capes)}, skins = ${JSON.stringify(data.skins)} WHERE homeAccountId = ${account?.homeAccountId}`.run();
			account?.setCapes(data.capes);
			account?.setSkins(data.skins);
		},
		onError(err) {
			error(err.message, { file: "/skins.lazy" });
			console.error(err);
		},
		mutationFn: async (action: {
			skinId?: string;
			capeId?: string;
			variant: Skin["variant"];
		}) => {
			if (!account) throw new Error("No profile data");
			if (!action.skinId) throw new Error("Missing skinId");

			const token = (await acquireToken()) as AuthenticationResultExtended;
			const accessToken = token.tokens.mcAccessToken;
			if (!accessToken)
				throw new Error("Failed to get minecraft access tokens");

			const currentSkin = account.getActiveSkin();
			const currentCape = account.getActiveCape();

			let response = null;
			// We are trying to set skin from https://visage.surgeplay.com/processedskin
			if (action.skinId[0] === "X") {
				response = await uploadSkin(
					{
						url: `https://visage.surgeplay.com/processedskin/${action.skinId}.png`,
						variant: action.variant,
					},
					accessToken,
				);
				// this is a upload
			} else if (
				action.skinId.startsWith("http") ||
				action.skinId.startsWith("asset://")
			) {
				response = await uploadSkin(
					{
						url: action.skinId,
						variant: action.variant,
					},
					accessToken,
				);
				// set skin to a existing skin / variant has changed
			} else if (
				action.skinId !== currentSkin?.id ||
				action.variant !== currentSkin.variant
			) {
				const skin = account.skins.find((e) => e.id === action.skinId);
				if (!skin)
					throw new Error("Failed to find skin to set", {
						cause: action.skinId,
					});
				response = await uploadSkin(
					{
						url: action.skinId,
						variant: action.variant,
					},
					accessToken,
				);
			}

			if (action.capeId !== currentCape?.id) {
				response = await setCape(accessToken, action.capeId);
			}

			return response;
		},
	});

	useEffect(() => {
		if (target.current && !isLoading && account) {
			const activeSkin = account.getActiveSkin();
			const activeCape = account.getActiveCape();

			viewer.current = new SkinViewer({
				canvas: target.current,
				animation: new IdleAnimation(),
				width: 300,
				height: 400,
				model: activeSkin?.variant === "CLASSIC" ? "default" : "slim",
				skin: activeSkin?.url,
				cape: activeCape?.url,
			});

			dispatch({
				type: "INIT",
				variant: activeSkin?.variant ?? "SLIM",
				activeSkinId: activeSkin?.id,
				activeCapeId: activeCape?.id,
			});
		}

		return () => {
			viewer.current?.dispose();
		};
	}, [isLoading, account]);

	const loadDefault = (name: string) => {
		dispatch({ type: "SET_SKIN", id: name });
		viewer.current?.loadSkin(
			`https://visage.surgeplay.com/processedskin/${name}.png`,
			{ model: content.variant === "CLASSIC" ? "default" : "slim" },
		);
	};

	return (
		<>
			<div className={cn("hidden h-full", { block: !content.isReady })}>
				<Loading />
			</div>
			<div
				className={cn("flex flex-col gap-5 px-8 pt-4 pb-10", {
					hidden: !content.isReady,
				})}
			>
				<header className="flex flex-wrap items-center gap-4">
					<h1 className="flex-1 text-2xl font-semibold">Skins</h1>
					<div className="flex items-center gap-2">
						<Switch
							checked={content.variant === "SLIM"}
							onCheckedChange={(value) => {
								dispatch({
									type: "SET_VARIANT",
									value: value ? "SLIM" : "CLASSIC",
								});
								const data = account?.skins.find(
									(e) => e.id === content.activeSkinId,
								);
								if (data)
									viewer.current?.loadSkin(data.url, {
										model: value ? "slim" : "default",
									});
							}}
							id="slim-arms"
						/>
						<Label htmlFor="slim-arms" className="font-normal">
							Slim arms
						</Label>
					</div>
					<Button
						disabled={mutation.isPending}
						onClick={() =>
							toastAwaitProimse(
								mutation.mutateAsync({
									capeId: content.activeCapeId,
									skinId: content.activeSkinId,
									variant: content.variant,
								}),
								{
									loading: "Updating",
									error: "Failed to update",
									success: { title: "Updated" },
								},
							)
						}
					>
						Save changes
					</Button>
				</header>

				<div className="flex flex-wrap items-start gap-6">
					<section
						aria-label="Preview"
						className="bg-card flex flex-[1_1_300px] items-center justify-center rounded-2xl border p-4 lg:sticky lg:top-4"
					>
						<canvas className="h-100 w-75" ref={target} />
					</section>

					<div className="flex min-w-0 flex-[999_1_420px] flex-col gap-6">
						<section className="flex flex-col gap-3">
							<h2 className="text-[15px] font-semibold">Your skins</h2>
							<div className="grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-3">
								{account?.skins.map((e) => (
									<DisplayItem
										onClick={() => {
											dispatch({ type: "SET_SKIN", id: e.id });
											viewer.current?.loadSkin(e.url, {
												model:
													content.variant === "CLASSIC" ? "default" : "slim",
											});
										}}
										skin={e.url}
										active={content.activeSkinId === e.id}
										key={e.id}
									/>
								))}
								<button
									onClick={async () => {
										const download = await downloadDir();
										const file = await open({
											multiple: false,
											defaultPath: download,
											directory: false,
											title: "Select player skin",
											filters: [
												{
													extensions: ["png"],
													name: "png",
												},
											],
										});
										if (!file) return;
										const cf = convertFileSrc(file);
										dispatch({ type: "ADD_SKIN", url: cf });
										viewer.current?.loadSkin(cf, { model: "default" });
									}}
									type="button"
									className="text-muted-foreground hover:text-foreground hover:border-muted-foreground/40 flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs transition-colors"
								>
									<Plus />
									Upload PNG
								</button>
							</div>
						</section>

						<section className="flex flex-col gap-3">
							<h2 className="text-[15px] font-semibold">Default skins</h2>
							<div className="grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-3">
								{DEFAULT_NAMES.map((e) => (
									<DisplayItem
										onClick={() => loadDefault(e)}
										active={content.activeSkinId === e}
										skin={`https://visage.surgeplay.com/processedskin/${e}.png`}
										key={`skin-${e}`}
									/>
								))}
							</div>
						</section>

						<section className="flex flex-col gap-3">
							<h2 className="text-[15px] font-semibold">Capes</h2>
							<div className="grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-3">
								<button
									onClick={() => {
										viewer.current?.loadCape(null);
										dispatch({ type: "SET_CAPE" });
									}}
									aria-pressed={!content.activeCapeId}
									className={cn(
										"bg-card text-muted-foreground flex aspect-square items-center justify-center rounded-xl border text-sm transition-colors",
										{ "border-primary bg-accent": !content.activeCapeId },
									)}
									type="button"
								>
									No cape
								</button>
								{account?.capes.map((e) => (
									<DisplayItem
										onClick={() => {
											dispatch({ type: "SET_CAPE", id: e.id });
											viewer.current?.loadCape(e.url);
										}}
										cape={e.url}
										active={content.activeCapeId === e.id}
										key={e.id}
									/>
								))}
							</div>
						</section>
					</div>
				</div>
			</div>
		</>
	);
});

MinecraftSkinControl.displayName = "MinecraftSkinControl";

export const Route = createLazyFileRoute("/_authenticated/skins")({
	component: MinecraftSkinControl,
	errorComponent: (error) => <ErrorComponent error={error} />,
	pendingComponent: Loading,
});
