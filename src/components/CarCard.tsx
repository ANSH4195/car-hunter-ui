import {
	Car,
	ChevronDown,
	ChevronUp,
	Droplet,
	Eye,
	EyeOff,
	Fuel,
	Gauge,
	Heart,
	MapPin,
	Trash2,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import type { Listing } from "@/hooks/useListings";

type Props = {
	listing: Listing;
	onHide?: (id: string) => Promise<void>;
	onRemove?: (id: string) => Promise<void>;
	onRestore?: (id: string) => Promise<void>;
	onShortlist?: (id: string) => void;
	isShortlisted?: boolean;
	alwaysExpanded?: boolean;
	/** Desktop layout: image gets its own full-height column on the left */
	sideImage?: boolean;
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Scraped variants often repeat the make/model/year/fuel
 * (e.g. "Porsche Cayenne, 2016, Diesel"). Those are shown elsewhere on
 * the card, so strip them and tidy the leftover punctuation.
 */
function cleanVariant(l: Listing) {
	if (!l.variant) return "";
	let v = l.variant;
	for (const term of [l.make, l.model, l.year?.toString(), l.fuel]) {
		if (term) v = v.replace(new RegExp(`(?<![\\w-])${escapeRe(term)}(?![\\w-])`, "gi"), "");
	}
	return v
		.replace(/\s+,/g, ",")
		.replace(/,{2,}/g, ",")
		.replace(/\s{2,}/g, " ")
		.replace(/^[\s,;\-–|/]+|[\s,;\-–|/]+$/g, "")
		.trim();
}

function formatPrice(price: number | null) {
	if (price == null) return "—";
	if (price >= 100000) return `₹${(price / 100000).toFixed(1)}L`;
	return `₹${price.toLocaleString("en-IN")}`;
}

function formatKms(kms: number) {
	return `${kms.toLocaleString("en-IN")} km`;
}

function formatKmsShort(kms: number | null) {
	if (kms == null) return "—";
	return `${Math.ceil(kms / 1000)}K km`;
}

export function CarCard({
	listing,
	onHide,
	onRemove,
	onRestore,
	onShortlist,
	isShortlisted,
	alwaysExpanded,
	sideImage,
}: Props) {
	const [imageOpen, setImageOpen] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const isExpanded = alwaysExpanded || expanded;
	const [removing, setRemoving] = useState(false);
	const [hiding, setHiding] = useState(false);

	const handleRemove = () => {
		if (!onRemove) return;
		setRemoving(true);
		setTimeout(() => onRemove(listing.id), 500);
	};

	const handleHide = () => {
		if (!onHide) return;
		setHiding(true);
		setTimeout(() => onHide(listing.id), 500);
	};

	const handleRestore = () => {
		if (!onRestore) return;
		setHiding(true);
		setTimeout(() => onRestore(listing.id), 500);
	};

	const logoSlug = listing.make?.toLowerCase().replace(/\s+/g, "-");
	const logoUrl = logoSlug ? `/car-hunter-ui/logos/${logoSlug}.png` : null;

	const modelText = [listing.model, cleanVariant(listing)]
		.filter(Boolean)
		.join(" ");

	const title = [listing.make, listing.model, listing.variant]
		.filter(Boolean)
		.join(" ");

	const lowestPrice =
		listing.price ??
		Math.min(...Object.values(listing.sources ?? {}).map((s) => s.price));

	const primaryUrl = Object.values(listing.sources ?? {})[0]?.url;

	const handleTileClick = () => {
		if (primaryUrl) window.open(primaryUrl, "_blank", "noreferrer");
	};

	const specs = [
		listing.location && {
			icon: MapPin,
			label: listing.location,
			tint: "bg-peach",
		},
		listing.color && { icon: Droplet, label: listing.color, tint: "bg-mint" },
	].filter(Boolean) as {
		icon: typeof MapPin;
		label: string;
		tint: string;
	}[];

	const iconBtn =
		"size-8 rounded-lg border-[1.5px] border-ink bg-card shadow-brutal-sm hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal active:translate-x-0.5 active:translate-y-0.5 active:shadow-none";

	const actions = onRestore ? (
		<Button
			variant="ghost"
			size="icon-sm"
			onClick={handleRestore}
			aria-label="Restore listing"
			className={`${iconBtn} hover:bg-mint`}
		>
			<Eye />
		</Button>
	) : (
		<>
			{onShortlist && (
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={() => onShortlist(listing.id)}
					aria-label={
						isShortlisted ? "Remove from shortlist" : "Add to shortlist"
					}
					className={`${iconBtn} ${
						isShortlisted
							? "bg-pink text-rose-600 hover:bg-pink"
							: "hover:bg-pink hover:text-rose-600"
					}`}
				>
					<Heart fill={isShortlisted ? "currentColor" : "none"} />
				</Button>
			)}
			{onHide && (
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={handleHide}
					aria-label="Hide listing"
					className={`${iconBtn} hover:bg-butter`}
				>
					<EyeOff />
				</Button>
			)}
			{onRemove && (
				<Button
					variant="ghost"
					size="icon-sm"
					onClick={handleRemove}
					aria-label="Delete listing"
					className={`${iconBtn} hover:bg-peach hover:text-destructive`}
				>
					<Trash2 />
				</Button>
			)}
		</>
	);

	const sourceEntries = Object.entries(listing.sources ?? {});
	const sourceBadges = (extra: string) =>
		sourceEntries.map(([source, { url }]) => (
			<a
				key={source}
				href={url}
				target="_blank"
				rel="noreferrer"
				onClick={(e) => e.stopPropagation()}
				title={source}
				className={`flex size-7 items-center justify-center rounded-md border border-ink/60 bg-card hover:bg-lavender transition-colors ${extra}`}
			>
				<img
					src={`https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32`}
					alt={source}
					className="w-4 h-4 rounded-sm"
				/>
			</a>
		));

	const titleRow = (clamp: string) => (
		<p className="flex items-start gap-1.5 text-[0.95rem] font-semibold leading-snug">
			{listing.year && (
				<span className="mt-px shrink-0 rounded-md bg-lavender px-1.5 text-xs font-semibold leading-5 tabular-nums">
					{listing.year}
				</span>
			)}
			{logoUrl && (
				<img
					src={logoUrl}
					alt={listing.make ?? ""}
					className="mt-0.5 h-4 w-4 object-contain shrink-0"
					onError={(e) => {
						(e.currentTarget as HTMLImageElement).style.display =
							"none";
					}}
				/>
			)}
			{modelText && <span className={`min-w-0 ${clamp}`}>{modelText}</span>}
		</p>
	);

	const animClass = `${removing ? " animate-remove-card pointer-events-none" : ""}${hiding ? " animate-hide-card pointer-events-none" : ""}`;
	const cardClass =
		"group/card rounded-xl border-[1.5px] border-ink bg-card shadow-brutal overflow-hidden transition-[transform,box-shadow] duration-150 hover:-translate-x-px hover:-translate-y-px hover:shadow-brutal-lg";

	const imageDialog = listing.image_url && (
		<Dialog open={imageOpen} onOpenChange={setImageOpen}>
			<DialogContent className="max-w-3xl sm:max-w-3xl p-2 bg-card">
				<DialogTitle className="sr-only">{title}</DialogTitle>
				<img
					src={listing.image_url}
					alt={title}
					className="w-full rounded-xl object-contain max-h-[80vh]"
				/>
			</DialogContent>
		</Dialog>
	);

	// Desktop: image | details | vertical action stack — no header/body split
	if (sideImage) {
		const details = [
			listing.kms != null && { icon: Gauge, label: formatKms(listing.kms) },
			listing.fuel && { icon: Fuel, label: listing.fuel },
			listing.location && { icon: MapPin, label: listing.location },
		].filter(Boolean) as { icon: typeof Gauge; label: string }[];

		return (
			<>
				<div className={`${cardClass} h-full flex${animClass}`}>
					<div className="relative shrink-0 w-2/5 min-h-44 self-stretch border-r-[1.5px] border-ink bg-muted">
						{listing.image_url ? (
							<button
								type="button"
								onClick={() => setImageOpen(true)}
								className="absolute inset-0 overflow-hidden"
								aria-label="View full image"
							>
								<img
									src={listing.image_url}
									alt={title}
									loading="lazy"
									className="h-full w-full object-contain transition-transform duration-300 group-hover/card:scale-[1.03]"
								/>
							</button>
						) : (
							<div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
								<Car size={28} />
							</div>
						)}
					</div>

					{/* biome-ignore lint/a11y/useSemanticElements: card body opens the listing; nested links elsewhere prevent <a> */}
					<div
						role="link"
						tabIndex={0}
						onClick={handleTileClick}
						onKeyDown={(e) => e.key === "Enter" && handleTileClick()}
						className="flex-1 min-w-0 flex flex-col gap-2 p-3 cursor-pointer hover:bg-lavender/30 transition-colors outline-none focus-visible:bg-lavender/50"
					>
						{titleRow("line-clamp-2")}
						<ul className="flex flex-col gap-1 text-sm text-muted-foreground">
							{details.map(({ icon: Icon, label }) => (
								<li key={label} className="flex items-center gap-1.5 min-w-0">
									<Icon size={13} className="shrink-0 text-ink/70" />
									<span className="truncate tabular-nums">{label}</span>
								</li>
							))}
						</ul>
						<span className="mt-auto w-fit rounded-md border-[1.5px] border-ink bg-mint px-2 text-base font-bold leading-7 text-ink tabular-nums">
							{formatPrice(lowestPrice)}
						</span>
					</div>

					<div className="shrink-0 flex flex-col gap-1.5 border-l-[1.5px] border-dashed border-ink/40 bg-background/60 p-2">
						{actions}
						{sourceEntries.length > 0 && (
							<div className="mt-auto flex flex-col items-center gap-1.5 pt-1">
								{sourceEntries.map(([source, { url }]) => (
									<a
										key={source}
										href={url}
										target="_blank"
										rel="noreferrer"
										title={source}
										className="flex size-8 items-center justify-center opacity-80 transition-opacity hover:opacity-100"
									>
										<img
											src={`https://www.google.com/s2/favicons?domain=${new URL(url).hostname}&sz=32`}
											alt={source}
											className="size-5 rounded-sm"
										/>
									</a>
								))}
							</div>
						)}
					</div>
				</div>
				{imageDialog}
			</>
		);
	}

	return (
		<>
			<div
				className={`${cardClass}${alwaysExpanded ? " h-full flex flex-col" : ""}${animClass}`}
			>
				{/* Tile row — clicking goes to link */}
				{/* biome-ignore lint/a11y/useSemanticElements: nested action buttons prevent wrapping in <a> */}
				<div
					role="link"
					tabIndex={0}
					onClick={handleTileClick}
					onKeyDown={(e) => e.key === "Enter" && handleTileClick()}
					className="flex items-center gap-3 cursor-pointer px-3 py-2.5 hover:bg-lavender/40 transition-colors outline-none focus-visible:bg-lavender/60"
				>
					{!isExpanded &&
						(listing.image_url ? (
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									setImageOpen(true);
								}}
								className="shrink-0 w-14 h-14 overflow-hidden rounded-lg border-[1.5px] border-ink bg-muted"
								aria-label="View full image"
							>
								<img
									src={listing.image_url}
									alt={title}
									loading="lazy"
									className="h-full w-full object-contain"
								/>
							</button>
						) : (
							<div className="shrink-0 w-14 h-14 rounded-lg border-[1.5px] border-ink bg-muted" />
						))}

					<div className="flex-1 min-w-0">
						{titleRow("truncate")}
						<p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
							<span className="rounded-md border-[1.5px] border-ink bg-mint px-1.5 text-sm font-bold leading-5 text-ink tabular-nums">
								{formatPrice(lowestPrice)}
							</span>
							{(listing.kms != null || listing.fuel) && (
								<span className="truncate tabular-nums">
									{[
										listing.kms != null &&
											formatKmsShort(listing.kms),
										listing.fuel,
									]
										.filter(Boolean)
										.join(" · ")}
								</span>
							)}
						</p>
					</div>

					{!alwaysExpanded && (
						<button
							type="button"
							onClick={(e) => {
								e.stopPropagation();
								setExpanded((v) => !v);
							}}
							className={`shrink-0 flex items-center justify-center text-ink transition-all ${iconBtn}${isExpanded ? " bg-lavender" : ""}`}
							aria-label={isExpanded ? "Collapse" : "Expand"}
						>
							{isExpanded ? (
								<ChevronUp size={16} />
							) : (
								<ChevronDown size={16} />
							)}
						</button>
					)}
				</div>

				{/* Expanded details — clicks don't navigate */}
				{isExpanded && (
					// biome-ignore lint/a11y/noStaticElementInteractions: stops tile click from firing when interacting with details
					<div
						className={`border-t-[1.5px] border-dashed border-ink/40 bg-background/60 p-3${alwaysExpanded ? " flex-1" : ""}`}
						onClick={(e) => e.stopPropagation()}
						onKeyDown={(e) => e.stopPropagation()}
					>
						<div className={`flex gap-3${alwaysExpanded ? " h-full" : " items-start"}`}>
							{listing.image_url && (
								<button
									type="button"
									onClick={() => setImageOpen(true)}
									className={`shrink-0 w-28 h-28 overflow-hidden rounded-lg border-[1.5px] border-ink bg-card shadow-brutal-sm${alwaysExpanded ? " self-center" : ""}`}
									aria-label="View full image"
								>
									<img
										src={listing.image_url}
										alt={title}
										loading="lazy"
										className="h-full w-full object-contain"
									/>
								</button>
							)}
							<div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
								<div className="flex flex-wrap gap-1.5">
									{specs.map(({ icon: Icon, label, tint }) => (
										<span
											key={label}
											className={`inline-flex max-w-full items-center gap-1 rounded-full border border-ink/70 ${tint} px-2 py-0.5 text-xs font-medium text-ink`}
										>
											<Icon size={12} className="shrink-0" />
											<span className="truncate">{label}</span>
										</span>
									))}
								</div>
								<div className="flex items-center justify-between gap-2">
									<div className="flex gap-1.5">{actions}</div>
									{sourceEntries.length > 0 && (
										<div className="flex gap-1">{sourceBadges("")}</div>
									)}
								</div>
							</div>
						</div>
					</div>
				)}
			</div>

			{imageDialog}
		</>
	);
}
