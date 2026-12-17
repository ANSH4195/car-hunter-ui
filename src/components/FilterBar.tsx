import { Check, ChevronDown, Menu, SlidersHorizontal, X } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
	selectTriggerClass,
} from "@/components/ui/select";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	BUDGET_PRICE,
	type FilterOptions,
	type Filters,
	KMS_OPTIONS,
	PRICE_OPTIONS,
} from "@/hooks/useFilters";

const SORT_OPTIONS = [
	{ value: "first_seen_desc", label: "Newest first" },
	{ value: "price_asc", label: "Price: low to high" },
	{ value: "price_desc", label: "Price: high to low" },
	{ value: "year_desc", label: "Year: newest" },
	{ value: "kms_asc", label: "KMs: lowest" },
];

function WebsiteMultiSelect({
	value,
	onChange,
	websites,
	className,
}: {
	value: string[];
	onChange: (v: string[]) => void;
	websites: string[];
	className?: string;
}) {
	const [open, setOpen] = useState(false);
	const [pos, setPos] = useState({ top: 0, left: 0, width: 0 });
	const ref = useRef<HTMLDivElement>(null);
	const btnRef = useRef<HTMLButtonElement>(null);
	const dropdownRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!open) return;
		const handler = (e: MouseEvent) => {
			if (
				ref.current && !ref.current.contains(e.target as Node) &&
				dropdownRef.current && !dropdownRef.current.contains(e.target as Node)
			)
				setOpen(false);
		};
		document.addEventListener("mousedown", handler);
		return () => document.removeEventListener("mousedown", handler);
	}, [open]);

	const handleOpen = () => {
		if (btnRef.current) {
			const r = btnRef.current.getBoundingClientRect();
			setPos({ top: r.bottom + 4, left: r.left, width: r.width });
		}
		setOpen((v) => !v);
	};

	const toggle = (site: string) =>
		onChange(
			value.includes(site)
				? value.filter((s) => s !== site)
				: [...value, site],
		);

	const label =
		value.length === 0
			? "All Sites"
			: value.length === 1
				? value[0]
				: `${value.length} Sites`;

	return (
		<div ref={ref} className={className ?? ""}>
			<button
				ref={btnRef}
				type="button"
				onClick={handleOpen}
				aria-expanded={open}
				className={`${selectTriggerClass} h-9 w-full${value.length > 0 ? " bg-lavender" : ""}`}
			>
				<span className="flex-1 text-left">{label}</span>
				<ChevronDown className="pointer-events-none size-4 text-ink" />
			</button>
			{open && createPortal(
				<div
					ref={dropdownRef}
					style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width, zIndex: 50 }}
					className="min-w-36 rounded-xl border-[1.5px] border-ink bg-popover text-popover-foreground shadow-brutal p-1"
				>
					{websites.map((site) => (
						<label
							key={site}
							onClick={() => toggle(site)}
							className="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 text-sm hover:bg-lavender"
						>
							<span className={`flex size-4 items-center justify-center rounded border-[1.5px] border-ink ${value.includes(site) ? "bg-primary" : "bg-card"}`}>
								{value.includes(site) && (
									<Check className="size-3 text-ink" strokeWidth={3} />
								)}
							</span>
							{site}
						</label>
					))}
				</div>,
				document.body,
			)}
		</div>
	);
}

type SharedProps = {
	filters: Filters;
	onChange: (f: Partial<Filters>) => void;
	onReset: () => void;
	options: FilterOptions;
	countWith: (f: Partial<Filters>) => number;
};

type Props = SharedProps & {
	mobileOpen: boolean;
	onMobileOpenChange: (open: boolean) => void;
};

const formatLakh = (n: number) => `₹${n / 100000}L`;

type Opt = { value: string; label: string; count?: number; note?: string };

/** One filter dropdown; "all" is the empty choice and maps to null */
function FilterSelect({
	value,
	onValueChange,
	options,
	anyLabel,
	selectedLabel,
	className,
}: {
	value: string | null;
	onValueChange: (v: string | null) => void;
	options: Opt[];
	anyLabel?: string;
	selectedLabel?: string;
	className: string;
}) {
	return (
		<Select
			value={value ?? "all"}
			onValueChange={(v) => onValueChange(v === "all" ? null : (v as string))}
		>
			<SelectTrigger className={className}>
				<SelectValue>
					{value == null
						? anyLabel
						: (selectedLabel ??
							options.find((o) => o.value === value)?.label)}
				</SelectValue>
			</SelectTrigger>
			<SelectContent className="w-max min-w-(--anchor-width)">
				{anyLabel && <SelectItem value="all">{anyLabel}</SelectItem>}
				{options.map((o) => (
					<SelectItem key={o.value} value={o.value}>
						<span className="flex-1">
							{o.label}
							{o.note && (
								<span className="ml-1.5 rounded-full bg-mint px-1.5 text-[0.7rem] font-semibold">
									{o.note}
								</span>
							)}
						</span>
						{o.count != null && (
							<span
								className={`tabular-nums text-xs ${o.count === 0 ? "text-muted-foreground/60" : "text-muted-foreground"}`}
							>
								{o.count}
							</span>
						)}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}

function FilterControls({
	filters,
	onChange,
	showLabels = false,
	options,
	countWith,
}: {
	filters: Filters;
	onChange: (f: Partial<Filters>) => void;
	showLabels?: boolean;
	options: FilterOptions;
	countWith: (f: Partial<Filters>) => number;
}) {
	// Compact mode = horizontal pill strip; active filters get a lavender fill
	const tw = (active: boolean) =>
		`${showLabels ? "w-full" : "shrink-0 rounded-full pl-3.5"}${active ? " bg-lavender" : ""}`;

	const wrap = (label: string, el: React.ReactNode) =>
		showLabels ? (
			<div className="flex flex-col gap-1.5">
				<span className="text-[0.7rem] font-semibold text-muted-foreground uppercase tracking-wider">
					{label}
				</span>
				{el}
			</div>
		) : (
			el
		);

	const toNum = (v: string | null) => (v == null ? null : Number(v));

	return (
		<>
			{wrap(
				"Model",
				<FilterSelect
					className={tw(filters.model != null)}
					value={filters.model}
					onValueChange={(v) => onChange({ model: v })}
					anyLabel="All Models"
					options={options.models.map((m) => ({
						value: m,
						label: m,
						count: countWith({ model: m }),
					}))}
				/>,
			)}

			{wrap(
				"Max Price",
				<FilterSelect
					className={tw(filters.maxPrice != null)}
					value={filters.maxPrice?.toString() ?? null}
					onValueChange={(v) => onChange({ maxPrice: toNum(v) })}
					anyLabel="Any Price"
					selectedLabel={
						filters.maxPrice != null
							? `Under ${formatLakh(filters.maxPrice)}`
							: undefined
					}
					options={PRICE_OPTIONS.map((p) => ({
						value: p.toString(),
						label: `Under ${formatLakh(p)}`,
						note: p === BUDGET_PRICE ? "budget" : undefined,
						count: countWith({ maxPrice: p }),
					}))}
				/>,
			)}

			{wrap(
				"Min Year",
				<FilterSelect
					className={tw(filters.minYear != null)}
					value={filters.minYear?.toString() ?? null}
					onValueChange={(v) => onChange({ minYear: toNum(v) })}
					anyLabel="Any Year"
					options={options.years.map((y) => ({
						value: y.toString(),
						label: `${y}+`,
						count: countWith({ minYear: y }),
					}))}
				/>,
			)}

			{wrap(
				"Max KMs",
				<FilterSelect
					className={tw(filters.maxKms != null)}
					value={filters.maxKms?.toString() ?? null}
					onValueChange={(v) => onChange({ maxKms: toNum(v) })}
					anyLabel="Any KMs"
					options={KMS_OPTIONS.map((k) => ({
						value: k.toString(),
						label: `Under ${k / 1000}K`,
						count: countWith({ maxKms: k }),
					}))}
				/>,
			)}

			{wrap(
				"State",
				<FilterSelect
					className={tw(filters.state != null)}
					value={filters.state}
					onValueChange={(v) => onChange({ state: v })}
					anyLabel="All States"
					options={options.states.map((st) => ({
						value: st,
						label: st,
						count: countWith({ state: st }),
					}))}
				/>,
			)}

			{options.websites.length > 0 &&
				wrap(
					"Website",
					<WebsiteMultiSelect
						value={filters.websites}
						onChange={(v) => onChange({ websites: v })}
						websites={options.websites}
						className={showLabels ? "w-full" : "shrink-0 [&>button]:rounded-full [&>button]:pl-3.5"}
					/>,
				)}

			{wrap(
				"Sort",
				<FilterSelect
					className={tw(filters.sort !== "first_seen_desc")}
					value={filters.sort}
					onValueChange={(v) =>
						onChange({
							sort: (v ?? "first_seen_desc") as Filters["sort"],
						})
					}
					options={SORT_OPTIONS}
				/>,
			)}
		</>
	);
}

export function MobileFilterButton({ onOpen }: { onOpen: () => void }) {
	return (
		<Button
			variant="ghost"
			size="icon-sm"
			onClick={onOpen}
			aria-label="Open filters"
			className="md:hidden"
		>
			<SlidersHorizontal />
		</Button>
	);
}

export function NavButton({ onOpen }: { onOpen: () => void }) {
	return (
		<Button
			variant="ghost"
			size="icon-sm"
			onClick={onOpen}
			aria-label="Open navigation"
			className="md:hidden"
		>
			<Menu />
		</Button>
	);
}

export function FilterStrip({
	filters,
	onChange,
	onReset,
	options,
	countWith,
}: SharedProps) {
	return (
		<div className="hidden md:block sticky top-[60px] z-10 border-b-2 border-ink bg-background/90 backdrop-blur">
			<div className="shortlist-scroll flex items-center gap-2.5 overflow-x-auto px-6 pt-3 pb-3.5">
				<span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-sky px-3 h-9 text-sm font-semibold">
					<SlidersHorizontal size={14} /> Filters
				</span>
				<FilterControls
					filters={filters}
					onChange={onChange}
					options={options}
					countWith={countWith}
				/>
				<Button
					variant="outline"
					className="shrink-0 rounded-full px-4 hover:bg-peach"
					onClick={onReset}
				>
					<X /> Reset
				</Button>
			</div>
		</div>
	);
}

export function FilterBar({
	filters,
	onChange,
	onReset,
	mobileOpen,
	onMobileOpenChange,
	options,
	countWith,
}: Props) {
	return (
		<Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
				<SheetContent
					side="right"
					showCloseButton={false}
					className="flex flex-col gap-0 px-0 pt-0"
				>
					<div className="flex items-center justify-between px-4 h-[60px] border-b-2 border-ink">
						<SheetTitle className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-sky px-2.5 py-0.5 text-sm">
							<SlidersHorizontal size={13} /> Filters
						</SheetTitle>
						<SheetClose
							render={
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label="Close filters"
								/>
							}
						>
							<X />
						</SheetClose>
					</div>
					<div className="flex flex-col gap-4 px-4 pt-4 flex-1">
						<FilterControls
							filters={filters}
							onChange={onChange}
							showLabels
							options={options}
							countWith={countWith}
						/>
					</div>
					<div className="px-4 py-4 border-t-2 border-ink mt-auto">
						<Button
							variant="outline"
							className="w-full hover:bg-peach"
							onClick={onReset}
						>
							Reset filters
						</Button>
					</div>
				</SheetContent>
			</Sheet>
	);
}
