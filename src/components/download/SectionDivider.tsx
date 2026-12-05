type Props = {
	count: number;
	label: string;
};

const SectionDivider: React.FC<React.PropsWithChildren<Props>> = ({
	children,
	count,
	label,
}) => {
	return (
		<div className="flex items-center gap-2">
			<h2 className="text-[15px] font-semibold">{label}</h2>
			<span className="text-muted-foreground font-mono text-xs">{count}</span>
			<div className="ml-auto flex gap-2">{children}</div>
		</div>
	);
};

export default SectionDivider;
