import { debounce } from "es-toolkit/function";
import { memo, useMemo } from "react";
import { useSearch } from "@/hooks/useSearch";
import searchManager, { type IndexType } from "@/lib/system/searchManager";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "../ui/select";

export const SearchBar: React.FC = memo(() => {
	const search = useSearch();
	const queryHandler = useMemo(
		() =>
			debounce(
				(
					ev:
						| React.FormEvent<HTMLFormElement>
						| React.ChangeEvent<HTMLInputElement>,
				) => {
					let query = "";
					if (ev.type === "submit") {
						const data = new FormData(ev.target as HTMLFormElement);
						query = data.get("query")?.toString() ?? "";
					} else {
						query = (ev.target as HTMLInputElement).value;
					}

					searchManager.setOffset(0).setQuery(query).update();
				},
				500,
			),
		[],
	);

	return (
		<header className="flex flex-col gap-4 border-b px-8 pt-4 pb-4">
			<h1 className="text-2xl font-semibold">Workshop</h1>
			<search className="flex flex-wrap items-center gap-3">
				<form
					className="min-w-60 flex-1"
					onSubmit={(ev) => {
						ev.preventDefault();
						queryHandler(ev);
					}}
				>
					<Input
						name="query"
						id="search-box"
						defaultValue={search.query}
						placeholder="Search Modrinth…"
						aria-label="Search"
						onChange={queryHandler}
					/>
				</form>

				<Label className="text-muted-foreground font-normal text-nowrap">
					Sort
				</Label>
				<Select
					items={{
						relevance: "Relevance",
						downloads: "Downloads",
						follows: "Follows",
						newest: "Newest",
						updated: "Updated",
					}}
					defaultValue={search.index}
					onValueChange={(e: IndexType | null) => {
						if (!e) return;
						searchManager.setIndex(e).setOffset(0).update();
					}}
				>
					<SelectTrigger className="w-36">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="relevance">Relevance</SelectItem>
						<SelectItem value="downloads">Downloads</SelectItem>
						<SelectItem value="follows">Follows</SelectItem>
						<SelectItem value="newest">Newest</SelectItem>
						<SelectItem value="updated">Updated</SelectItem>
					</SelectContent>
				</Select>

				<Label className="text-muted-foreground font-normal text-nowrap">
					Per page
				</Label>
				<Select
					defaultValue={search.limit.toString()}
					onValueChange={(e) => {
						if (!e) return;
						searchManager
							.setLimit(Number.parseInt(e, 10))
							.setOffset(0)
							.update();
					}}
				>
					<SelectTrigger className="max-w-min">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="6">6</SelectItem>
						<SelectItem value="12">12</SelectItem>
						<SelectItem value="18">18</SelectItem>
						<SelectItem value="24">24</SelectItem>
						<SelectItem value="48">48</SelectItem>
						<SelectItem value="96">96</SelectItem>
					</SelectContent>
				</Select>
			</search>
		</header>
	);
});
SearchBar.displayName = "SearchBar";
