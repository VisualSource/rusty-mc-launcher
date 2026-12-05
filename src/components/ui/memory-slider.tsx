import { cn } from "cn";
import { use, useState } from "react";
import { getSystemRam } from "@/lib/api/plugins/content";
import { range } from "@/lib/range";
import { Slider } from "./slider";

let memoryCache:
	| Promise<{ min: number; max: number; ticks: number[] }>
	| undefined;
const getMemory = () => {
	memoryCache = memoryCache
		? memoryCache
		: getSystemRam().then((ram) => {
				let max = ram;
				if (ram >= 32) {
					max = 32;
				}
				return { min: 2, max: max - 5, ticks: range(2, max - 5, 1) };
			});

	return memoryCache;
};

export const MemorySlider: React.FC<{
	name?: string;
	value: number;
	onChange: (value: number) => void;
}> = ({ name, value, onChange }) => {
	const { min, max, ticks } = use(getMemory());
	const [state, setState] = useState(value);

	return (
		<div className="my-2 w-full grow items-center">
			<div className="mb-1 text-right font-mono text-sm">{state} GB</div>
			<Slider
				name={name}
				onValueCommitted={(v) => onChange(typeof v === "number" ? v : v[0])}
				onValueChange={(v) => setState(typeof v === "number" ? v : v[0])}
				value={[state]}
				min={min}
				max={max}
				step={1}
			/>
			<div className="relative mt-1.5 flex w-full flex-row">
				{ticks.map((v) => (
					<span
						key={`maxMemory-${v}`}
						style={{ width: `${100 / ticks.length}%`, maxWidth: "none" }}
						className={cn("text-center text-sm font-light", {
							"text-10 touch-none opacity-40 select-none": v >= 0 && v <= max,
						})}
						role="presentation"
					>
						{v % 2 === 0 ? v : "|"}
					</span>
				))}
			</div>
		</div>
	);
};
