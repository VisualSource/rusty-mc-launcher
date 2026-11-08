import { LoaderCircle } from "lucide-react";

export const Loading: React.FC = () => {
	return (
		<div className="flex h-full w-full items-center justify-center gap-2 p-2">
			<div className="inline-block animate-spin">
				<LoaderCircle className="text-foreground" />
			</div>
			<span>Loading...</span>
		</div>
	);
};
