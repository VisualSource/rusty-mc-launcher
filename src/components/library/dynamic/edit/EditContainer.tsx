import { DragDropProvider } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import update from "immutability-helper";
import { Plus } from "lucide-react";
import { memo, useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Command, CommandItem, CommandList } from "@/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { queryClient } from "@/lib/api/queryClient";
import { nanoid } from "@/lib/nanoid";
import { type Card, OPTIONS, STORAGE_KEY } from "../EditConsts";
import { CardItem } from "./CardItem";

type DragEndHandler = React.ComponentProps<
	typeof DragDropProvider
>["onDragEnd"];

const getLocalState = () => {
	try {
		const items = localStorage.getItem(STORAGE_KEY);
		if (!items) return [];

		return JSON.parse(items) as Card[];
	} catch (error) {
		console.error(error);
		return [];
	}
};

export const EditContainer: React.FC<{
	setEditMode: React.Dispatch<React.SetStateAction<boolean>>;
}> = memo(({ setEditMode }) => {
	const [cards, setCards] = useState(getLocalState());
	const [popoverOpen, setPopoverOpen] = useState(false);

	const findCard = useCallback(
		(id: string) => {
			const card = cards.filter((c) => c.id === id)[0] as Card;
			return {
				card,
				index: cards.indexOf(card),
			};
		},
		[cards],
	);

	// dnd-kit reorders the DOM while dragging; commit the new order once on drop
	const onDragEnd = useCallback(
		(event: Parameters<NonNullable<DragEndHandler>>[0]) => {
			const { source } = event.operation;
			if (event.canceled || !isSortable(source)) return;
			const { initialIndex, index } = source;
			if (initialIndex === index) return;

			setCards((data) => {
				const next = update(data, {
					$splice: [
						[initialIndex, 1],
						[index, 0, data[initialIndex]],
					],
				});
				localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
				return next;
			});
		},
		[],
	);

	const deleteCard = useCallback(
		(id: string) => {
			const { index } = findCard(id);

			setCards((e) => {
				const data = update(e, {
					$splice: [[index, 1]],
				});
				localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
				return data;
			});
		},
		[findCard],
	);

	const addCard = useCallback((id: string, type: string) => {
		setCards((data) => {
			const next = [...data, { id, type, params: {} } as Card];
			localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
			return next;
		});
	}, []);

	const updateCard = useCallback(
		(id: string, key: Record<string, unknown>) => {
			const { index } = findCard(id);

			setCards((data) => {
				const next = update(data, {
					[index]: key,
				});
				localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
				return next;
			});
		},
		[findCard],
	);

	return (
		<div className="container space-y-4">
			<Button
				onClick={() => {
					queryClient.invalidateQueries({ queryKey: ["HOME_LAYOUT"] });
					setEditMode(false);
				}}
				size="sm"
				className="w-full"
			>
				Done
			</Button>

			<DragDropProvider onDragEnd={onDragEnd}>
				{cards.map((card, index) => (
					<CardItem
						key={card.id}
						card={card}
						index={index}
						deleteCard={deleteCard}
						updateCard={updateCard}
					/>
				))}
			</DragDropProvider>

			<Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
				<PopoverTrigger asChild>
					<Button variant="outline" className="w-full" size="sm">
						<Plus />
					</Button>
				</PopoverTrigger>
				<PopoverContent>
					<Command>
						<CommandList>
							{Object.values(OPTIONS).map((item) => (
								<CommandItem
									key={item.id}
									onSelect={() => {
										addCard(nanoid(8), item.id);
										setPopoverOpen(false);
									}}
								>
									{item.title}
								</CommandItem>
							))}
						</CommandList>
					</Command>
				</PopoverContent>
			</Popover>
		</div>
	);
});
