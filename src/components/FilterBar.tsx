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
import type { Filters } from "@/hooks/useFilters";

const MAKES = [
	"Audi",
	"BMW",
	"Ford",
	"Jeep",
	"Mercedes-Benz",
	"Mitsubishi",
	"Skoda",
	"Volkswagen",
	"Volvo",
];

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
	states: string[];
	websites: string[];
};

type Props = SharedProps & {
	mobileOpen: boolean;
	onMobileOpenChange: (open: boolean) => void;
};

function FilterControls({
	filters,
	onChange,
	showLabels = false,
	states,
	websites,
}: {
	filters: Filters;
	onChange: (f: Partial<Filters>) => void;
	showLabels?: boolean;
	states: string[];
	websites: string[];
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

	return (
		<>
			{wrap(
				"Make",
				<Select
					value={filters.make ?? "all"}
					onValueChange={(v) =>
						onChange({ make: v === "all" ? null : v })
					}
				>
					<SelectTrigger className={tw(filters.make != null)}>
						<SelectValue>{filters.make ?? "All Makes"}</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Makes</SelectItem>
						{MAKES.map((m) => (
							<SelectItem key={m} value={m}>
								{m}
							</SelectItem>
						))}
					</SelectContent>
				</Select>,
			)}

			{wrap(
				"State",
				<Select
					value={filters.state ?? "all"}
					onValueChange={(v) =>
						onChange({ state: v === "all" ? null : v })
					}
				>
					<SelectTrigger className={tw(filters.state != null)}>
						<SelectValue>
							{filters.state ?? "All States"}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All States</SelectItem>
						{states.map((s) => (
							<SelectItem key={s} value={s}>
								{s}
							</SelectItem>
						))}
					</SelectContent>
				</Select>,
			)}

			{websites.length > 0 &&
				wrap(
					"Website",
					<WebsiteMultiSelect
						value={filters.websites}
						onChange={(v) => onChange({ websites: v })}
						websites={websites}
						className={showLabels ? "w-full" : "shrink-0 [&>button]:rounded-full [&>button]:pl-3.5"}
					/>,
				)}

			{wrap(
				"Min Year",
				<Select
					value={filters.minYear?.toString() ?? "all"}
					onValueChange={(v) =>
						onChange({ minYear: v === "all" ? null : Number(v) })
					}
				>
					<SelectTrigger className={tw(filters.minYear != null)}>
						<SelectValue>
							{filters.minYear
								? `${filters.minYear}+`
								: "Any Year"}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">Any Year</SelectItem>
						{[2018, 2019, 2020, 2021, 2022, 2023, 2024].map((y) => (
							<SelectItem key={y} value={y.toString()}>
								{y}+
							</SelectItem>
						))}
					</SelectContent>
				</Select>,
			)}

			{wrap(
				"Max KMs",
				<Select
					value={filters.maxKms?.toString() ?? "all"}
					onValueChange={(v) =>
						onChange({ maxKms: v === "all" ? null : Number(v) })
					}
				>
					<SelectTrigger className={tw(filters.maxKms != null)}>
						<SelectValue>
							{filters.maxKms
								? `Under ${filters.maxKms / 1000}K`
								: "Any KMs"}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">Any KMs</SelectItem>
						{[25000, 50000, 75000, 100000, 125000].map((k) => (
							<SelectItem key={k} value={k.toString()}>
								Under {k / 1000}K
							</SelectItem>
						))}
					</SelectContent>
				</Select>,
			)}

			{wrap(
				"Sort",
				<Select
					value={filters.sort}
					onValueChange={(v) =>
						onChange({ sort: v as Filters["sort"] })
					}
				>
					<SelectTrigger className={tw(filters.sort !== "first_seen_desc")}>
						<SelectValue>
							{
								SORT_OPTIONS.find(
									(o) => o.value === filters.sort,
								)?.label
							}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						{SORT_OPTIONS.map((o) => (
							<SelectItem key={o.value} value={o.value}>
								{o.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>,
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
	states,
	websites,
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
					states={states}
					websites={websites}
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
	states,
	websites,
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
							states={states}
							websites={websites}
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
