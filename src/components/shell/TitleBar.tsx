import { useIsMaximized } from "@hook/useIsMaximized";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { Copy, Minus, Square, X } from "lucide-react";
import { Notifications } from "@/components/navbar/Notifications";

const appWindow = getCurrentWebviewWindow();

const controlClass =
	"flex h-full w-11 items-center justify-center text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

/** Frameless-window strip: drag region, notifications and window controls. */
export const TitleBar: React.FC<{ showNotifications?: boolean }> = ({
	showNotifications = true,
}) => {
	const isMaximized = useIsMaximized();

	return (
		<header
			className="flex h-9 shrink-0 items-center justify-end"
			data-tauri-drag-region
		>
			{showNotifications ? <Notifications /> : null}
			<button
				type="button"
				aria-label="Minimize"
				className={controlClass}
				onClick={() => appWindow.minimize()}
			>
				<Minus className="size-4" />
			</button>
			<button
				type="button"
				aria-label={isMaximized ? "Restore" : "Maximize"}
				className={controlClass}
				onClick={() => appWindow.toggleMaximize()}
			>
				{isMaximized ? (
					<Copy className="size-3.5" />
				) : (
					<Square className="size-3.5" />
				)}
			</button>
			<button
				type="button"
				aria-label="Close"
				className={`${controlClass} hover:bg-red-600 hover:text-white`}
				onClick={() => appWindow.close()}
			>
				<X className="size-4" />
			</button>
		</header>
	);
};
