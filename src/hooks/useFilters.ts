import { useMemo, useState } from "react";
import type { Listing } from "./useListings";

export type SortKey =
	| "first_seen_desc"
	| "price_asc"
	| "price_desc"
	| "year_desc"
	| "kms_asc";

export type Filters = {
	/** "Make Model", e.g. "Porsche Cayenne" */
	model: string | null;
	minYear: number | null;
	maxKms: number | null;
	maxPrice: number | null;
	state: string | null;
	websites: string[];
	sort: SortKey;
};

/** Options derived from the loaded listings, so nothing goes stale when scraper targets change */
export type FilterOptions = {
	models: string[];
	years: number[];
	states: string[];
	websites: string[];
};

// The scraper already drops cars over ~110k km, so "Any" is effectively its cap
export const KMS_OPTIONS = [50000, 75000, 100000];
export const PRICE_OPTIONS = [3000000, 3500000, 4000000, 4500000];
export const BUDGET_PRICE = 4000000;

const DEFAULT_FILTERS: Filters = {
	model: null,
	minYear: null,
	maxKms: null,
	maxPrice: null,
	state: null,
	websites: [],
	sort: "first_seen_desc",
};

export const modelKey = (l: Listing) => `${l.make} ${l.model}`;

/** Listed price, falling back to the cheapest source */
export function effectivePrice(l: Listing): number | null {
	if (l.price != null) return l.price;
	const prices = Object.values(l.sources ?? {}).map((s) => s.price);
	return prices.length > 0 ? Math.min(...prices) : null;
}

const num = (v: string | null) => (v ? Number(v) : null);

function readFromUrl(): Filters {
	const p = new URLSearchParams(window.location.search);
	const sort = p.get("sort") as SortKey | null;
	const sites = p.get("sites");
	return {
		model: p.get("model"),
		minYear: num(p.get("year")),
		maxKms: num(p.get("kms")),
		maxPrice: num(p.get("price")),
		state: p.get("state"),
		websites: sites ? sites.split(",") : [],
		sort: sort ?? "first_seen_desc",
	};
}

function writeToUrl(f: Filters) {
	const p = new URLSearchParams();
	if (f.model) p.set("model", f.model);
	if (f.minYear) p.set("year", String(f.minYear));
	if (f.maxKms) p.set("kms", String(f.maxKms));
	if (f.maxPrice) p.set("price", String(f.maxPrice));
	if (f.state) p.set("state", f.state);
	if (f.websites.length > 0) p.set("sites", f.websites.join(","));
	if (f.sort !== "first_seen_desc") p.set("sort", f.sort);
	const qs = p.toString();
	history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
}

function applyFilters(listings: Listing[], f: Filters): Listing[] {
	const ws = new Set(f.websites);
	return listings.filter(
		(l) =>
			(!f.model || modelKey(l).toLowerCase() === f.model.toLowerCase()) &&
			(!f.minYear || (l.year ?? 0) >= f.minYear) &&
			(!f.maxKms || (l.kms ?? Infinity) <= f.maxKms) &&
			(!f.maxPrice || (effectivePrice(l) ?? Infinity) <= f.maxPrice) &&
			(!f.state || l.state?.toLowerCase() === f.state.toLowerCase()) &&
			(ws.size === 0 ||
				Object.keys(l.sources ?? {}).some((k) => ws.has(k))),
	);
}

function buildOptions(listings: Listing[]): FilterOptions {
	const uniq = <T>(xs: (T | null | undefined)[]) =>
		[...new Set(xs.filter((x): x is T => x != null && x !== ""))].sort();
	const presentYears = listings
		.map((l) => l.year)
		.filter((y): y is number => y != null);
	const years =
		presentYears.length === 0
			? []
			: Array.from(
					{
						length:
							Math.max(...presentYears) -
							Math.min(...presentYears) +
							1,
					},
					(_, i) => Math.min(...presentYears) + i,
				);
	return {
		models: uniq(listings.map(modelKey)),
		years,
		states: uniq(listings.map((l) => l.state)),
		websites: uniq(listings.flatMap((l) => Object.keys(l.sources ?? {}))),
	};
}

export function useFilters(listings: Listing[]) {
	const [filters, setFilters] = useState<Filters>(() => readFromUrl());

	const options = useMemo(() => buildOptions(listings), [listings]);

	const filtered = useMemo(() => {
		return [...applyFilters(listings, filters)].sort((a, b) => {
			switch (filters.sort) {
				case "price_asc":
					return (
						(effectivePrice(a) ?? Infinity) -
						(effectivePrice(b) ?? Infinity)
					);
				case "price_desc":
					return (effectivePrice(b) ?? 0) - (effectivePrice(a) ?? 0);
				case "year_desc":
					return (b.year ?? 0) - (a.year ?? 0);
				case "kms_asc":
					return (a.kms ?? Infinity) - (b.kms ?? Infinity);
				default:
					return (
						new Date(b.first_seen).getTime() -
						new Date(a.first_seen).getTime()
					);
			}
		});
	}, [listings, filters]);

	/** How many listings remain if `partial` is applied on top of the current filters */
	const countWith = (partial: Partial<Filters>) =>
		applyFilters(listings, { ...filters, ...partial }).length;

	const update = (partial: Partial<Filters>) =>
		setFilters((prev) => {
			const next = { ...prev, ...partial };
			writeToUrl(next);
			return next;
		});

	const reset = () => {
		setFilters(DEFAULT_FILTERS);
		writeToUrl(DEFAULT_FILTERS);
	};

	return { filters, filtered, options, countWith, update, reset };
}
