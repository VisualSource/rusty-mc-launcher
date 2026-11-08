import { cn } from "@/lib/utils";
import { FormControl, FormItem, FormLabel } from "../ui/form";
import { RadioGroupItem } from "../ui/radio-group";

export const Theme: React.FC<{
	currentValue: string;
	value: string;
	title: string;
}> = ({ value, title, currentValue }) => {
	return (
		<FormItem>
			<FormLabel>
				<FormControl>
					<RadioGroupItem value={value} className="sr-only" />
				</FormControl>
				<div className="flex cursor-pointer flex-col">
					<div
						data-state={currentValue === value ? "checked" : "unchecked"}
						className="data-[state=checked]:border-primary border-muted bg-popover hover:bg-accent hover:text-accent-foreground items-center rounded-md border-2 p-1"
					>
						<div
							data-theme={value}
							className="bg-background dark space-y-2 rounded-s p-2"
						>
							<div className="bg-accent space-y-2 rounded-md p-2 shadow-xs">
								<div className="bg-primary h-2 w-[80px] rounded-lg" />
								<div className="bg-primary h-2 w-[100px] rounded-lg" />
							</div>
							<div className="bg-primary flex items-center space-x-2 rounded-md p-2 shadow-xs">
								<div className="bg-primary-foreground h-4 w-4 rounded-full" />
								<div className="bg-primary-foreground h-2 w-[100px] rounded-lg" />
							</div>
							<div className="bg-background flex items-center space-x-2 rounded-md p-2 shadow-xs">
								<div className="bg-accent h-4 w-4 rounded-full" />
								<div className="bg-accent h-2 w-[100px] rounded-lg" />
							</div>
						</div>
					</div>
					<span
						className={cn(
							"block w-full p-2 text-center font-normal",
							currentValue === value && "underline",
						)}
					>
						{title}
					</span>
				</div>
			</FormLabel>
		</FormItem>
	);
};
