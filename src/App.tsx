import { EyeOff, List } from "lucide-react";
import { useLayoutEffect, useState } from "react";
import { CarCard } from "./components/CarCard";
import {
	FilterBar,
	FilterSidebar,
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
				<div className="px-4 py-3 border-b">
					<SheetTitle>Car Hunter</SheetTitle>
				</div>
				<nav className="flex flex-col py-2">
					<Button
						variant="ghost"
						className={`justify-start gap-3 rounded-none px-4 h-11${currentView === "active" ? " bg-muted" : ""}`}
						onClick={() => {
							onViewChange("active");
							onOpenChange(false);
						}}
					>
						<List size={16} />
						Active Listings
					</Button>
					<Button
						variant="ghost"
						className={`justify-start gap-3 rounded-none px-4 h-11${currentView === "hidden" ? " bg-muted" : ""}`}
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
		<main className="p-4">
			{loading && <p className="text-muted-foreground">Loading…</p>}
			{error && <p className="text-destructive">Error: {error}</p>}
			{!loading && !error && listings.length === 0 && (
				<p className="text-muted-foreground">
					No uninterested listings.
				</p>
			)}
			{!loading && !error && listings.length > 0 && (
				<div className="overflow-hidden">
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
			<header className="sticky top-0 z-10 bg-background border-b px-4 py-3 flex items-center justify-between">
				<div className="flex items-center gap-2">
					<NavButton onOpen={() => setNavOpen(true)} />
					<h1 className="text-lg font-semibold">Car Hunter</h1>
				</div>
				<div className="flex items-center gap-2">
					{view === "active" && !loading && !error && (
						<span className="text-sm text-muted-foreground">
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
				<div className="flex flex-1">
					{(() => {
						const states = [...new Set(listings.map((l) => l.state).filter(Boolean) as string[])].sort();
						const websites = [...new Set(listings.flatMap((l) => Object.keys(l.sources ?? {})))].sort();
						const sharedProps = { filters, onChange: update, onReset: reset, states, websites };
						return (
							<>
								<FilterSidebar {...sharedProps} />
								<FilterBar
									{...sharedProps}
									mobileOpen={mobileFiltersOpen}
									onMobileOpenChange={setMobileFiltersOpen}
								/>
							</>
						);
					})()}

					<main className="flex-1 min-w-0 p-4">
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
								<div className="mb-4">
									<div
										className="w-full flex items-center justify-center mb-3"
										style={{
											height: "15px",
											background: [
												"linear-gradient(to bottom, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 55%)",
												"linear-gradient(to right, var(--background) 0%, #C1272D 18%, #C1272D 82%, var(--background) 100%)",
											].join(", "),
										}}
									>
										<span
											className="text-white font-bold tracking-[0.3em] select-none"
											style={{ fontSize: "8px" }}
										>
											SHORTLIST
										</span>
									</div>
									<div className="shortlist-scroll flex gap-3 overflow-x-auto pb-2">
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
									<div className="h-px bg-border mx-1 mt-3" />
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
							<div className={isDesktop ? "grid grid-cols-2 gap-3" : "overflow-hidden"}>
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
