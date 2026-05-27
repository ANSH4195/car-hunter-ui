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
				className={`${selectTriggerClass} h-8 w-full${value.length > 0 ? " border-ring" : ""}`}
			>
				<span className="flex-1 text-left">{label}</span>
				<ChevronDown className="pointer-events-none size-4 text-muted-foreground" />
			</button>
			{open && createPortal(
				<div
					ref={dropdownRef}
					style={{ position: "fixed", top: pos.top, left: pos.left, width: pos.width, zIndex: 50 }}
					className="min-w-36 rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 p-1"
				>
					{websites.map((site) => (
						<label
							key={site}
							onClick={() => toggle(site)}
							className="flex items-center gap-2 cursor-pointer rounded-md px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
						>
							<span className={`flex size-3.5 items-center justify-center rounded-sm border ${value.includes(site) ? "bg-muted-foreground border-muted-foreground" : "border-muted-foreground/40 bg-muted/60"}`}>
								{value.includes(site) && (
									<Check className="size-2.5 text-background" />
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
	const tw = (fixed: string) => (showLabels ? "w-full" : `${fixed} shrink-0`);

	const wrap = (label: string, el: React.ReactNode) =>
		showLabels ? (
			<div className="flex flex-col gap-1.5">
				<span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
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
					<SelectTrigger className={tw("w-36")}>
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
					<SelectTrigger className={tw("w-36")}>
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
						className={showLabels ? "w-full" : "w-36 shrink-0"}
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
					<SelectTrigger className={tw("w-28")}>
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
					<SelectTrigger className={tw("w-36")}>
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
					<SelectTrigger className={tw("w-44")}>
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

export function FilterSidebar({
	filters,
	onChange,
	onReset,
	states,
	websites,
}: SharedProps) {
	return (
		<aside className="hidden md:flex flex-col gap-4 w-1/5 shrink-0 border-r px-4 py-4 sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto">
			<p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Filters</p>
			<FilterControls
				filters={filters}
				onChange={onChange}
				showLabels
				states={states}
				websites={websites}
			/>
			<Button variant="outline" className="w-full mt-auto" onClick={onReset}>
				Reset filters
			</Button>
		</aside>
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
					<div className="flex items-center justify-between px-4 py-3">
						<SheetTitle>Filters</SheetTitle>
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
					<hr className="border-border" />
					<div className="flex flex-col gap-4 px-4 pt-4 flex-1">
						<FilterControls
							filters={filters}
							onChange={onChange}
							showLabels
							states={states}
							websites={websites}
						/>
					</div>
					<div className="px-4 py-4 border-t mt-auto">
						<Button
							variant="outline"
							className="w-full"
							onClick={onReset}
						>
							Reset filters
						</Button>
					</div>
				</SheetContent>
			</Sheet>
	);
}
