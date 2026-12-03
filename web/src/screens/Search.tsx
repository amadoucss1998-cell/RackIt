import { useEffect, useState } from "react";
import { R, useStore } from "../store";
import { categories, conditions, counties } from "../seed";
import { ChipRow, Chip, EmptyState, Field, GradButton, IconSearch, ListingGrid, TopBar, Backdrop, useNav } from "../ui";

const SORTS = ["Newest", "Lowest price", "Highest price", "Most viewed"];

export function SearchTab() {
  useStore();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("all");
  const [county, setCounty] = useState("All counties");
  const [cond, setCond] = useState("Any condition");
  const [sort, setSort] = useState("Newest");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const num = (v: string) => (v ? R.toUsd(parseInt(v, 10)) : null);
  const results = R.search(query, cat === "all" ? null : cat, county === "All counties" ? null : county,
    cond === "Any condition" ? null : cond, num(min), num(max), sort);
  const active = [cat !== "all", county !== "All counties", cond !== "Any condition", !!min, !!max].filter(Boolean).length;
  const catLabels = ["All", ...categories.map((c) => `${c.emoji} ${c.name}`)];
  const catIds = ["all", ...categories.map((c) => c.id)];

  useEffect(() => {
    const t = setTimeout(() => query.trim() && R.rememberSearch(query), 1500);
    return () => clearTimeout(t);
  }, [query]);

  return (
    <div className="scroll tabpad" style={{ paddingTop: 16 }}>
      <div className="stack-sm">
        <h1 className="h2 pad" style={{ fontSize: 28 }}>Search</h1>
        <div className="pad row" style={{ gap: 10 }}>
          <div className="grow"><Field value={query} onChange={(v) => setQuery(v.slice(0, 60))} label="What are you looking for?" icon={<IconSearch />} /></div>
          <button className="bouncy" aria-label="Filters" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}
            style={{ width: 56, height: 56, borderRadius: 16, fontSize: 18, flex: "none",
              background: showFilters || active ? "linear-gradient(135deg, var(--blue), var(--red))" : "rgba(255,255,255,.08)" }}>
            ⚙️{active > 0 ? active : ""}
          </button>
        </div>
        {!query.trim() && R.state.recentSearches.length > 0 && (
          <div className="pad">
            <div className="row"><span className="t-sm mid grow">Recent searches</span><button className="t-sm redl bouncy" onClick={() => R.clearSearches()}>Clear</button></div>
            <div className="chip-flow" style={{ marginTop: 8 }}>
              {R.state.recentSearches.map((r) => <Chip key={r} label={`🕘 ${r}`} on={false} onClick={() => setQuery(r)} />)}
            </div>
          </div>
        )}
        {showFilters && (
          <div className="stack-sm fade-in">
            <div className="pad field-label">Category</div>
            <ChipRow options={catLabels} selected={catLabels[Math.max(0, catIds.indexOf(cat))]} onSelect={(l) => setCat(catIds[catLabels.indexOf(l)])} />
            <div className="pad field-label">County</div>
            <ChipRow options={["All counties", ...counties]} selected={county} onSelect={setCounty} />
            <div className="pad field-label">Condition</div>
            <ChipRow options={["Any condition", ...conditions]} selected={cond} onSelect={setCond} />
            <div className="pad field-label">Price ({R.moneySymbol()})</div>
            <div className="pad row" style={{ gap: 10 }}>
              <div className="grow"><Field value={min} onChange={(v) => setMin(v.replace(/\D/g, "").slice(0, 8))} label="Min" inputMode="numeric" /></div>
              <div className="grow"><Field value={max} onChange={(v) => setMax(v.replace(/\D/g, "").slice(0, 8))} label="Max" inputMode="numeric" /></div>
            </div>
            {active > 0 && (
              <button className="pad t-sm redl bouncy" style={{ textAlign: "left" }}
                onClick={() => { setCat("all"); setCounty("All counties"); setCond("Any condition"); setMin(""); setMax(""); }}>Reset filters</button>
            )}
          </div>
        )}
        <ChipRow options={SORTS} selected={sort} onSelect={setSort} />
        <div className="pad t-sm mid">{results.length} item{results.length === 1 ? "" : "s"} found</div>
        {results.length === 0 && <EmptyState emoji="🔍" title="Nothing found" subtitle="Try another word or remove some filters." />}
        <ListingGrid list={results} />
      </div>
    </div>
  );
}

export function CategoryScreen({ id }: { id: string }) {
  useStore();
  const nav = useNav();
  const c = R.category(id);
  const [sort, setSort] = useState("Newest");
  const list = R.search("", id, null, null, null, null, sort);
  return (
    <>
      <Backdrop />
      <TopBar title={`${c.emoji} ${c.name}`} onBack={nav.pop} />
      <div className="scroll" style={{ paddingBottom: 40 }}>
        <div className="stack-sm">
          <ChipRow options={SORTS} selected={sort} onSelect={setSort} />
          <div className="pad mid">{list.length} item(s)</div>
          {list.length === 0 && (<>
            <EmptyState emoji={c.emoji} title="Nothing here yet" subtitle={`Be the first to sell something in ${c.name}.`} />
            <div className="pad"><GradButton style={{ width: "100%" }} onClick={() => nav.push({ name: "sell" })}>Sell in {c.name}</GradButton></div>
          </>)}
          <ListingGrid list={list} />
        </div>
      </div>
    </>
  );
}
