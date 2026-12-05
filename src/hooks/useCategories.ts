import { query } from "@lib/api/plugins/query";
import { Setting } from "@lib/models/settings";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { CATEGORIES_KEY } from "./keys";

export const categoriesQueryOptions = queryOptions({
	queryKey: [CATEGORIES_KEY],
	queryFn: () =>
		query`SELECT * FROM settings WHERE key LIKE 'category.%';`
			.as(Setting)
			.all(),
});

const useCategories = () => {
	const { data, error } = useSuspenseQuery(categoriesQueryOptions);
	if (error) throw error;
	return data;
};

export default useCategories;
