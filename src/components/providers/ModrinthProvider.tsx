import { modrinthContext } from "@lib/context/ModrinthContext";
import type { ModrinthClientApplication } from "@/lib/auth/modrinth";

export const ModrinthProvider = ({
	client,
	children,
}: React.PropsWithChildren<{ client: ModrinthClientApplication }>) => {
	return (
		<modrinthContext.Provider value={client}>
			{children}
		</modrinthContext.Provider>
	);
};
