import {
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import useCategoryGroup from "@hook/useCategoryGroup";
import CollectionItem from "./CollectionItem";
import { memo } from "react";

const Collection: React.FC<{
	id: string | null;
	name: string;
}> = memo(({ id, name }) => {
	const collections = useCategoryGroup(id);

	return (
		<AccordionItem value={name} className="border-none" >
			<AccordionTrigger className="from-accent/40 to-accent text-foreground flex w-full items-center bg-linear-to-r from-10% px-1 py-0.5" >
				<span className="@4xs/main:w-auto @4xs/main:text-sm inline-block w-1/2 overflow-hidden text-xs text-ellipsis whitespace-nowrap @3xs:text-base">
					{name} ({collections.length})
				</span>
			</AccordionTrigger>
			<AccordionContent>
				<ul>
					{collections.map((value) => (
						<CollectionItem
							uuid={value.id}
							key={value.id}
							icon={value.icon ?? ""}
							name={value.name}
						/>
					))}
				</ul>
			</AccordionContent>
		</AccordionItem>
	);
});

Collection.displayName = "Collection";

export default Collection;
