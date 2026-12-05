import { useAccount, useMsal } from "@azure/msal-react";
import { createLazyFileRoute } from "@tanstack/react-router";
import { cn } from "cn";
import { LogIn, LogOut, User2, Users2 } from "lucide-react";
import { LazyLoadImage } from "react-lazy-load-image-component";
import { Loading } from "@/components/Loading";
import { Panel, SettingRow } from "@/components/settings/SettingRow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useModrinth, useModrinthAccount } from "@/hooks/useModrinth";
import type { Account } from "@/lib/models/account";
import { toastAwaitProimse } from "@/lib/toast";

export const Route = createLazyFileRoute("/_authenticated/settings/accounts")({
	component: AccountsSettings,
	pendingComponent: Loading,
});

function AccountsSettings() {
	const modrinth = useModrinth();
	const modrinthAccount = useModrinthAccount();
	const account = useAccount();
	const { accounts } = useMsal();

	return (
		<>
			<Panel title="Microsoft accounts">
				{accounts.length ? (
					accounts.map((acc) => (
						<SettingRow
							key={acc.homeAccountId}
							title={
								<span className="flex items-center gap-3">
									{(acc as Account).id ? (
										<span
											className={cn(
												"size-10 shrink-0 overflow-hidden rounded-lg border",
												{
													"border-primary":
														account?.homeAccountId === acc.homeAccountId,
												},
											)}
										>
											<LazyLoadImage
												alt={(acc as Account).username}
												effect="blur"
												src={`https://visage.surgeplay.com/face/256/${(acc as Account).id}`}
											/>
										</span>
									) : null}
									<span className="flex flex-col">
										<span>{acc.name}</span>
										<span className="text-muted-foreground text-[13px] font-normal">
											{acc.username}
										</span>
									</span>
								</span>
							}
						>
							{account?.homeAccountId === acc.homeAccountId ? (
								<Badge>Active</Badge>
							) : (
								<Badge variant="secondary">Inactive</Badge>
							)}
						</SettingRow>
					))
				) : (
					<p className="text-muted-foreground flex items-center justify-center gap-2 p-5 text-sm">
						<Users2 className="size-4" />
						No accounts
					</p>
				)}
			</Panel>

			<Panel title="Modrinth">
				<SettingRow
					title={
						modrinth.isLoading ? (
							"Loading account details…"
						) : modrinthAccount ? (
							<span className="flex items-center gap-3">
								<Avatar>
									<AvatarImage src={modrinthAccount.avatar_url} />
									<AvatarFallback>
										<User2 />
									</AvatarFallback>
								</Avatar>
								<span className="flex flex-col">
									<span>{modrinthAccount.username}</span>
									<span className="text-muted-foreground text-[13px] font-normal">
										{modrinthAccount.name ?? modrinthAccount.email}
									</span>
								</span>
							</span>
						) : (
							"Not signed in"
						)
					}
					description={
						modrinthAccount
							? undefined
							: "Sign in to follow projects from the workshop."
					}
				>
					<Button
						variant="outline"
						onClick={() =>
							modrinthAccount
								? modrinth.logout()
								: toastAwaitProimse(modrinth.loginPopup(), {
										loading: "Logging in",
										error: "Failed to login",
										success: {
											title: "Success",
											text: "Logged into your modrinth account!",
										},
									})
						}
					>
						{modrinthAccount ? (
							<>
								<LogOut /> Sign out
							</>
						) : (
							<>
								<LogIn /> Sign in
							</>
						)}
					</Button>
				</SettingRow>
			</Panel>
		</>
	);
}
