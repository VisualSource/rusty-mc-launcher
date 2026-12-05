import { Popover, PopoverContent, PopoverTrigger } from "@component/ui/popover";
import { Bell } from "lucide-react";
import {
	type NotificationCenterItem,
	useNotificationCenter,
} from "react-toastify/addons/use-notification-center";
import { useModrinthNotifications } from "@/hooks/useModrinthNoitications";
import { Button } from "../ui/button";
import { Separator } from "../ui/separator";
import type { ToastData } from "../ui/toast";
import { TypographyH4 } from "../ui/typography";
import { Notification } from "./Notification";

export const Notifications = () => {
	const modrinth = useModrinthNotifications();
	const system = useNotificationCenter();

	const unreadCount = system.unreadCount + modrinth.unreadCount;

	return (
		<Popover>
			<PopoverTrigger
				aria-label={
					unreadCount > 0
						? `Notifications, ${unreadCount} unread`
						: "Notifications"
				}
				className="text-muted-foreground hover:bg-secondary hover:text-foreground relative flex h-full w-11 items-center justify-center transition-colors"
			>
				<Bell className="size-4" />
				{unreadCount > 0 ? (
					<span className="bg-primary text-primary-foreground absolute top-1 right-1.5 min-w-4 rounded-full px-1 font-mono text-[10px] leading-4 font-semibold">
						{unreadCount}
					</span>
				) : null}
			</PopoverTrigger>
			<PopoverContent align="end" sideOffset={4} className="w-80">
				<div className="flex justify-between">
					<TypographyH4>Notifications</TypographyH4>
				</div>
				<Separator className="mt-2 mb-4" />
				<div className="scrollbar max-h-56 overflow-y-auto pt-4">
					<ul className="min-h-[200px] space-y-2">
						{system.notifications.map((value) => (
							<Notification
								item={value}
								key={value.id}
								remove={system.remove}
							/>
						))}
						{modrinth.notifications.map((n) => (
							<Notification
								item={n as NotificationCenterItem<Partial<ToastData>>}
								key={n.id}
								remove={modrinth.remove}
							/>
						))}
					</ul>
				</div>
				<Separator className="mb-4" />
				<div className="flex justify-between">
					<Button
						size="sm"
						onClick={() => {
							system.clear();
							modrinth.clear();
						}}
						variant="secondary"
					>
						Clear All
					</Button>
					<Button
						size="sm"
						onClick={() => {
							system.markAllAsRead();
							modrinth.markAllAsRead();
						}}
					>
						Mark All Read
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
};
