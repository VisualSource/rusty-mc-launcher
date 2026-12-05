import { useSuspenseQuery } from "@tanstack/react-query";
import { TriangleAlert } from "lucide-react";
import { loadThemes } from "@/lib/api/themes";
import { Theme } from "./Theme";

export const EXTERNAL_THEMES_KEY = ["external-themes"];

export const ExternalThemes: React.FC<{ current: string }> = ({ current }) => {
	const { data } = useSuspenseQuery({
		queryKey: EXTERNAL_THEMES_KEY,
		queryFn: async () => {
			const { themes, errors } = await loadThemes();

			return {
				themes: Array.from(themes.values()),
				errors: errors.map((e) => e.message),
			};
		},
	});

	return (
		<>
			{data.themes.map((theme) => (
				<Theme
					key={theme.id}
					currentValue={current}
					value={theme.id}
					title={theme.name}
				/>
			))}
			{data.errors.length ? (
				<ul className="text-warning flex w-full flex-col gap-1 text-[13px]">
					{data.errors.map((message) => (
						<li key={message} className="flex items-center gap-1.5">
							<TriangleAlert className="size-3.5 shrink-0" />
							{message}
						</li>
					))}
				</ul>
			) : null}
		</>
	);
};
