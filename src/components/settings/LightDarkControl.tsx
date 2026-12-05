import { useState } from "react";
import { Switch } from "../ui/switch";
import { SettingRow } from "./SettingRow";

export const LightDarkControl: React.FC = () => {
	const [darkMode, setDarkMode] = useState(
		document.querySelector("html")?.classList.contains("dark"),
	);

	return (
		<SettingRow title="Dark mode" description="Use the dark colour scheme.">
			<Switch
				aria-label="Dark mode"
				checked={darkMode}
				onCheckedChange={(value) => {
					const target = document.querySelector("html");
					if (!target) return;
					target.classList.toggle("dark", value);

					if (value) {
						localStorage.removeItem("useLight");
					} else {
						localStorage.setItem("useLight", "1");
					}

					setDarkMode(value);
				}}
			/>
		</SettingRow>
	);
};
