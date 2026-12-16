import { Car, EyeOff, Heart, List } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { CarCard } from "./components/CarCard";
import {
	FilterBar,
	FilterStrip,
	MobileFilterButton,
	NavButton,
} from "./components/FilterBar";
import { Button } from "./components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "./components/ui/sheet";
import { useFilters } from "./hooks/useFilters";
import { useHiddenListings, useListings } from "./hooks/useListings";
import { useShortlist } from "./hooks/useShortlist";

type View = "active" | "hidden";

function NavDrawer({
	open,
	onOpenChange,
	currentView,
	onViewChange,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	currentView: View;
	onViewChange: (view: View) => void;
}) {
	return (
		<Sheet open={open} onOpenChange={onOpenChange}>
			<SheetContent side="left" className="w-64 px-0 pt-0">
				<div className="px-4 py-3 border-b-2 border-ink flex items-center gap-2">
					<span className="flex size-8 items-center justify-center rounded-lg border-[1.5px] border-ink bg-primary shadow-brutal-sm">
						<Car size={16} />
					</span>
					<SheetTitle>Car Hunter</SheetTitle>
				</div>
				<nav className="flex flex-col gap-2 p-3">
					<Button
						variant={currentView === "active" ? "default" : "outline"}
						className="justify-start gap-3 h-11 px-3"
						onClick={() => {
							onViewChange("active");
							onOpenChange(false);
						}}
					>
						<List size={16} />
						Active Listings
					</Button>
					<Button
						variant={currentView === "hidden" ? "default" : "outline"}
						className="justify-start gap-3 h-11 px-3"
						onClick={() => {
							onViewChange("hidden");
							onOpenChange(false);
						}}
					>
						<EyeOff size={16} />
						Uninterested
					</Button>
				</nav>
			</SheetContent>
		</Sheet>
	);
}

function HiddenView() {
	const { listings, loading, error, restore } = useHiddenListings();

	return (
		<main className="p-4 md:p-6 max-w-3xl mx-auto w-full">
			<h2 className="mb-4 inline-flex items-center gap-2 rounded-full border-[1.5px] border-ink bg-butter px-3 py-1 text-sm font-semibold shadow-brutal-sm">
				<EyeOff size={14} /> Uninterested
			</h2>
			{loading && <p className="text-muted-foreground">Loading…</p>}
			{error && <p className="text-destructive">Error: {error}</p>}
			{!loading && !error && listings.length === 0 && (
				<p className="text-muted-foreground">
					No uninterested listings.
				</p>
			)}
			{!loading && !error && listings.length > 0 && (
				<div className="flex flex-col gap-3">
					{listings.map((listing) => (
						<CarCard
							key={listing.id}
							listing={listing}
							onRestore={restore}
						/>
					))}
				</div>
			)}
		</main>
	);
}

function App() {
	const { listings, loading, error, hide, remove } = useListings();
	const { filters, filtered, update, reset } = useFilters(listings);
	const {
		shortlistedIds,
		isLoaded,
		toggle: toggleShortlist,
		removeFromShortlist,
	} = useShortlist();
	const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
	const [navOpen, setNavOpen] = useState(false);
	const [view, setView] = useState<View>("active");
	const [isDesktop, setIsDesktop] = useState(() => window.matchMedia("(min-width: 768px)").matches);

	useLayoutEffect(() => {
		const mq = window.matchMedia("(min-width: 768px)");
		const handler = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
		mq.addEventListener("change", handler);
		return () => mq.removeEventListener("change", handler);
	}, []);

	const hideAndUnshortlist = async (id: string) => {
		removeFromShortlist(id);
		return hide(id);
	};

	const removeAndUnshortlist = async (id: string) => {
		removeFromShortlist(id);
		return remove(id);
	};

	// Shortlisted from unfiltered listings so they always show regardless of filters
	const shortlistListings = listings.filter((l) => shortlistedIds.has(l.id));
	// Main list: filtered results with shortlisted cars excluded
	const mainListings = filtered.filter((l) => !shortlistedIds.has(l.id));

	return (
		<div className="min-h-screen bg-background flex flex-col">
			<header className="sticky top-0 z-20 h-[60px] bg-background/90 backdrop-blur border-b-2 border-ink px-4 flex items-center justify-between">
				<div className="flex items-center gap-2.5">
					<NavButton onOpen={() => setNavOpen(true)} />
					<span className="flex size-8 items-center justify-center rounded-lg border-[1.5px] border-ink bg-primary shadow-brutal-sm">
						<Car size={16} />
					</span>
					<h1 className="text-lg font-bold tracking-tight">Car Hunter</h1>
					<nav className="ml-4 hidden md:flex items-center gap-1.5">
						<Button
							variant={view === "active" ? "default" : "ghost"}
							size="sm"
							onClick={() => setView("active")}
						>
							<List /> Active
						</Button>
						<Button
							variant={view === "hidden" ? "default" : "ghost"}
							size="sm"
							onClick={() => setView("hidden")}
						>
							<EyeOff /> Uninterested
						</Button>
					</nav>
				</div>
				<div className="flex items-center gap-2">
					{view === "active" && !loading && !error && (
						<span className="rounded-full border-[1.5px] border-ink bg-butter px-2.5 py-0.5 text-xs font-semibold tabular-nums">
							{filtered.length} listing
							{filtered.length !== 1 ? "s" : ""}
						</span>
					)}
					{view === "active" && (
						<MobileFilterButton
							onOpen={() => setMobileFiltersOpen(true)}
						/>
					)}
				</div>
			</header>

			<NavDrawer
				open={navOpen}
				onOpenChange={setNavOpen}
				currentView={view}
				onViewChange={setView}
			/>

			{view === "active" && (
				<div className="flex flex-col flex-1">
					{(() => {
						const states = [...new Set(listings.map((l) => l.state).filter(Boolean) as string[])].sort();
						const websites = [...new Set(listings.flatMap((l) => Object.keys(l.sources ?? {})))].sort();
						const sharedProps = { filters, onChange: update, onReset: reset, states, websites };
						return (
							<>
								<FilterStrip {...sharedProps} />
								<FilterBar
									{...sharedProps}
									mobileOpen={mobileFiltersOpen}
									onMobileOpenChange={setMobileFiltersOpen}
								/>
							</>
						);
					})()}

					<main className="flex-1 min-w-0 p-4 md:p-6">
						{loading && (
							<p className="text-muted-foreground">
								Loading listings…
							</p>
						)}
						{error && (
							<p className="text-destructive">Error: {error}</p>
						)}

						{!loading &&
							!error &&
							isLoaded &&
							shortlistListings.length > 0 && (
								<div className="mb-6">
									<div className="mb-3 flex items-center gap-3">
										<span className="inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-ink bg-pink px-3 py-1 text-sm font-semibold shadow-brutal-sm">
											<Heart size={14} fill="currentColor" className="text-rose-600" />
											Shortlist
											<span className="rounded-full bg-card border border-ink px-1.5 text-xs tabular-nums">
												{shortlistListings.length}
											</span>
										</span>
										<div className="h-0 flex-1 border-t-[1.5px] border-dashed border-ink/40" />
									</div>
									<div className="shortlist-scroll flex gap-4 overflow-x-auto pt-1 pl-1 pb-3 pr-2">
										{shortlistListings.map((listing) => (
											<div key={listing.id} className="shrink-0 w-80 flex flex-col">
												<CarCard
													listing={listing}
													onShortlist={toggleShortlist}
													isShortlisted={true}
													onHide={hideAndUnshortlist}
													onRemove={removeAndUnshortlist}
													alwaysExpanded={true}
												/>
											</div>
										))}
									</div>
									<div className="mt-3 border-t-[1.5px] border-dashed border-ink/40" />
								</div>
							)}

						{!loading &&
							!error &&
							mainListings.length === 0 &&
							shortlistListings.length === 0 && (
								<p className="text-muted-foreground">
									No listings match your filters.
								</p>
							)}
						{!loading && !error && mainListings.length > 0 && (
							<div className={isDesktop ? "grid grid-cols-2 gap-4" : "flex flex-col gap-3"}>
								{mainListings.map((listing) => (
									<CarCard
										key={listing.id}
										listing={listing}
										onHide={hideAndUnshortlist}
										onRemove={removeAndUnshortlist}
										onShortlist={toggleShortlist}
										isShortlisted={shortlistedIds.has(
											listing.id,
										)}
										alwaysExpanded={isDesktop}
									/>
								))}
							</div>
						)}
					</main>
				</div>
			)}

			{view === "hidden" && <HiddenView />}
		</div>
	);
}

export default App;
