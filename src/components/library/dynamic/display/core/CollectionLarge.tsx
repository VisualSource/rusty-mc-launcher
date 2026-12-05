import { memo } from "react";
import { ProfileCard } from "@/components/library/ProfileCard";
import { Skeleton } from "@/components/ui/skeleton";
import useCategoryGroup from "@/hooks/useCategoryGroup";

export const CollectionLargeLoading: React.FC = memo(() => (
	<>
		{Array.from({ length: 4 }, (_, i) => (
			<Skeleton
				className="h-[92px] rounded-xl"
				// biome-ignore lint/suspicious/noArrayIndexKey: static skeleton placeholders have no identity
				key={`collection_skel_${i + 1}`}
			/>
		))}
	</>
));

const CollectionLarge: React.FC<{ cat: string }> = ({ cat }) => {
	const data = useCategoryGroup(cat);

	if (!data.length) {
		return (
			<p className="text-muted-foreground col-span-full text-sm">
				No profiles in this collection yet.
			</p>
		);
	}

	return (
		<>
			{data.map((value) => (
				<ProfileCard key={value.id} profile={value} />
			))}
		</>
	);
};

export default CollectionLarge;
