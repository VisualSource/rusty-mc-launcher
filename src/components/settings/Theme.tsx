import { cn } from "cn";
import { Label } from "../ui/label";
import { RadioGroupItem } from "../ui/radio-group";

export const Theme: React.FC<{
	currentValue: string;
	value: string;
	title: string;
}> = ({ value, title, currentValue }) => {
	const checked = currentValue === value;
	return (
		<Label className="flex w-40 cursor-pointer flex-col items-stretch gap-2 font-normal">
			<RadioGroupItem value={value} className="sr-only" />
			<div
				className={cn(
					"rounded-xl border-2 p-1 transition-colors",
					checked ? "border-primary" : "hover:border-muted-foreground/40",
				)}
			>
				{/* Preview renders the theme's own tokens. */}
				<div
					data-theme={value}
					className="bg-background dark flex flex-col gap-1.5 rounded-lg p-2"
				>
					<div className="bg-card flex flex-col gap-1.5 rounded-md border p-2">
						<div className="bg-foreground/80 h-1.5 w-16 rounded-full" />
						<div className="bg-muted-foreground/60 h-1.5 w-20 rounded-full" />
					</div>
					<div className="flex gap-1.5">
						<div className="bg-primary h-4 flex-1 rounded-md" />
						<div className="bg-secondary h-4 w-8 rounded-md" />
					</div>
				</div>
			</div>
			<span
				className={cn(
					"text-center text-[13px]",
					checked ? "text-foreground font-medium" : "text-muted-foreground",
				)}
			>
				{title}
			</span>
		</Label>
	);
};
