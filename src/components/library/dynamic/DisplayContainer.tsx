import { useSuspenseQuery } from "@tanstack/react-query";
import { Settings2 } from "lucide-react";
import { Suspense } from "react";
import { ErrorBoundary, type FallbackProps } from "react-error-boundary";
import { Button } from "@/components/ui/button";
import {
	DEFAULT_LAYOUT,
	OPTIONS,
	readHomeLayout,
	STORAGE_KEY,
} from "./EditConsts";

const ComponentError = (props: FallbackProps) => {
	return (
		<div className="text-destructive bg-card basis-full rounded-xl border p-4 text-sm">
			This card failed to load:{" "}
			{(props.error as Error)?.message ?? String(props.error ?? "Unknown")}
		</div>
	);
};

export const DisplayContainer: React.FC<{
	setEditMode: React.Dispatch<React.SetStateAction<boolean>>;
}> = ({ setEditMode }) => {
	const { data } = useSuspenseQuery({
		queryKey: ["HOME_LAYOUT"],
		queryFn: () => {
			// First run: persist the default so edit mode starts from it.
			if (!localStorage.getItem(STORAGE_KEY))
				localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_LAYOUT));
			return readHomeLayout();
		},
	});

	return (
		<section className="flex flex-col gap-4">
			<div className="flex items-center gap-3">
				<h2 className="flex-1 text-base font-semibold">Discover</h2>
				<Button
					variant="outline"
					size="sm"
					onClick={() => setEditMode((e) => !e)}
				>
					<Settings2 /> Customize home
				</Button>
			</div>
			<div className="flex flex-wrap gap-6">
				{data.map((e) => {
					const Content = OPTIONS[e.type].Content;
					return (
						<ErrorBoundary fallbackRender={ComponentError} key={e.id}>
							<Suspense>
								<Content params={e.params as Record<string, string>} />
							</Suspense>
						</ErrorBoundary>
					);
				})}
			</div>
		</section>
	);
};
