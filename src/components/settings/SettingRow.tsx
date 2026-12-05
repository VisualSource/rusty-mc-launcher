import { cn } from "cn";

/** Bordered card that groups settings; rows inside are divided by lines. */
export const Panel: React.FC<
	React.PropsWithChildren<{ title?: React.ReactNode; className?: string }>
> = ({ title, className, children }) => (
	<section className={cn("flex flex-col gap-3", className)}>
		{title ? <h2 className="text-[15px] font-semibold">{title}</h2> : null}
		<div className="bg-card divide-y rounded-xl border">{children}</div>
	</section>
);

/** One setting: label and description on the left, control on the right. */
export const SettingRow: React.FC<
	React.PropsWithChildren<{
		title: React.ReactNode;
		description?: React.ReactNode;
		className?: string;
	}>
> = ({ title, description, className, children }) => (
	<div
		className={cn("flex flex-wrap items-center gap-4 px-4.5 py-4", className)}
	>
		<div className="flex min-w-60 flex-1 flex-col gap-0.5">
			<span className="text-sm font-medium">{title}</span>
			{description ? (
				<span className="text-muted-foreground text-[13px]">{description}</span>
			) : null}
		</div>
		{children}
	</div>
);
