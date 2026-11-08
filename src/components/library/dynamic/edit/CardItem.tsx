import { useSortable } from "@dnd-kit/react/sortable";
import { cn } from "cn";
import { Settings2, Trash2 } from "lucide-react";
import { memo, Suspense, useState } from "react";
import { ErrorBoundary } from "react-error-boundary";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { type Card, OPTIONS } from "../EditConsts";

export const CardItem: React.FC<{
	card: Card;
	index: number;
	deleteCard: (id: string) => void;
	updateCard: (id: string, key: Record<string, unknown>) => void;
}> = memo(({ card, index, deleteCard, updateCard }) => {
	const { id, type } = card;
	const [open, setOpen] = useState(false);
	const { ref, isDragging } = useSortable({ id, index });

	const Opts = OPTIONS[type]?.Opts;

	return (
		<div
			ref={ref}
			className={cn(
				"flex cursor-move items-center justify-between border-2 border-dashed px-3 py-2 shadow-sm",
				// dnd-kit moves the real element (no ghost image), so keep it visible
				isDragging && "shadow-lg",
			)}
		>
			<h1>{OPTIONS[type].title}</h1>
			<div className="flex items-center">
				{Opts ? (
					<Popover open={open} onOpenChange={setOpen}>
						<PopoverTrigger asChild>
							<Button size="sm" variant="ghost">
								<Settings2 className="h-4 w-4" />
							</Button>
						</PopoverTrigger>
						<PopoverContent align="end">
							<ErrorBoundary fallback={<div />}>
								<Suspense>
									<Opts card={card} updateCard={updateCard} setOpen={setOpen} />
								</Suspense>
							</ErrorBoundary>
						</PopoverContent>
					</Popover>
				) : null}

				<Button
					onClick={() => deleteCard(id)}
					className="text-muted-foreground hover:text-white"
					variant="ghost"
					size="sm"
				>
					<Trash2 className="h-4 w-4" />
				</Button>
			</div>
		</div>
	);
});
