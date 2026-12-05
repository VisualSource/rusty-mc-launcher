import { cn } from "cn";

/** Frame for a customizable home-page card: heading, optional action, body. */
export const HomeCard: React.FC<
	React.PropsWithChildren<{
		title: React.ReactNode;
		action?: React.ReactNode;
		className?: string;
	}>
> = ({ title, action, className, children }) => (
	<section className={cn("flex min-w-0 flex-col gap-3.5", className)}>
		<div className="flex items-baseline gap-3">
			<h3 className="flex-1 truncate text-base font-semibold">{title}</h3>
			{action ? <span className="text-primary text-sm">{action}</span> : null}
		</div>
		{children}
	</section>
);
