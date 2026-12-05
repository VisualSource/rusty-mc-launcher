import { Image } from "lucide-react";
import { LazyLoadImage } from "react-lazy-load-image-component";
import type { Project } from "@/lib/api/modrinth/types.gen";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import {
	Carousel,
	CarouselContent,
	CarouselItem,
	CarouselNext,
	CarouselPrevious,
	useCarousel,
} from "../ui/carousel";
import { Separator } from "../ui/separator";

export const Gallery: React.FC<{
	gallery: NonNullable<Project["gallery"]>;
}> = ({ gallery }) => {
	const images = gallery.toSorted(
		(a, b) => (b?.ordering ?? 0) - (a?.ordering ?? 0),
	);

	return (
		<Carousel>
			<CarouselContent>
				{images.map((item, i) => (
					<CarouselItem key={item?.url}>
						<div className="flex h-80 items-center justify-center">
							<LazyLoadImage
								effect="blur"
								className="h-full w-full rounded-xl object-contain"
								wrapperProps={{
									style: { transitionDelay: "1s" },
								}}
								src={item?.url}
								alt={item?.title ?? `Gallery Image ${i}`}
							/>
						</div>
					</CarouselItem>
				))}
			</CarouselContent>

			<Separator className="my-2" />

			<div className="relative flex items-center justify-between px-6">
				<CarouselPrevious className="relative top-0 right-0 bottom-0 left-0 translate-y-0" />

				<Thumbnails images={images.slice(0, 6)} />
				<CarouselNext className="relative top-0 right-0 bottom-0 left-0 translate-y-0" />
			</div>
			<Separator className="my-2" />
		</Carousel>
	);
};

// inside <Carousel>, so it can read the carousel api from context
const Thumbnails: React.FC<{
	images: NonNullable<Project["gallery"]>;
}> = ({ images }) => {
	const { api } = useCarousel();
	return (
		<div className="flex gap-4 overflow-hidden">
			{images.map((item, i) => (
				<button
					type="button"
					key={item?.url}
					onClick={() => api?.scrollTo(i)}
					className="h-20 w-32"
				>
					<Avatar className="h-20 w-32 rounded-sm after:rounded-sm">
						<AvatarFallback className="rounded-sm">
							<Image />
						</AvatarFallback>
						<AvatarImage
							className="rounded-sm"
							src={item?.url}
							alt={item?.title ?? `Gallery Image ${i}`}
						/>
					</Avatar>
				</button>
			))}
		</div>
	);
};
