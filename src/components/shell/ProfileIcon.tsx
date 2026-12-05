import { cn } from "cn";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

/** Profile icon, falling back to the profile's initial on a tinted tile. */
export const ProfileIcon: React.FC<{
	name: string;
	icon?: string | null;
	className?: string;
}> = ({ name, icon, className }) => (
	<Avatar className={cn("size-8 rounded-md after:rounded-md", className)}>
		<AvatarImage className="rounded-md" src={icon ?? undefined} alt="" />
		<AvatarFallback className="bg-accent text-accent-foreground rounded-md font-semibold">
			{name.trim().charAt(0).toUpperCase() || "?"}
		</AvatarFallback>
	</Avatar>
);
