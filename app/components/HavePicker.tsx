"use client";

import { useId, useMemo, useRef, useState } from "react";

type Option = { id: string; name: string; latin: string; aliases: string[] };

/** How well an option matches the query: lower is better, null is no match. */
function rank(o: Option, q: string): { score: number; via?: string } | null {
  const name = o.name.toLowerCase();
  if (name.startsWith(q)) return { score: 0 };
  if (name.split(/[\s-]+/).some((w) => w.startsWith(q))) return { score: 1 };
  const alias = o.aliases.find((a) => a.toLowerCase().startsWith(q));
  if (alias) return { score: 2, via: alias };
  const wordAlias = o.aliases.find((a) => a.toLowerCase().split(/[\s-]+/).some((w) => w.startsWith(q)));
  if (wordAlias) return { score: 3, via: wordAlias };
  if (name.includes(q)) return { score: 4 };
  if (o.latin.toLowerCase().includes(q)) return { score: 5 };
  return null;
}

/**
 * "Already growing" as a type-to-search box. Picks become removable chips, each backed by a
 * hidden `have` input, so the form still submits as a plain GET and results stay shareable.
 * Only plants in our data can be picked: the engine can't use anything it doesn't know.
 */
export default function HavePicker({ options, initial }: { options: Option[]; initial: string[] }) {
  const [selected, setSelected] = useState<string[]>(() =>
    initial.filter((id) => options.some((o) => o.id === id)),
  );
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool = options.filter((o) => !selected.includes(o.id));
    if (!q) return pool.map((o) => ({ ...o, via: undefined as string | undefined }));
    return pool
      .map((o) => ({ o, r: rank(o, q) }))
      .filter((x) => x.r !== null)
      .sort((a, b) => a.r!.score - b.r!.score || a.o.name.localeCompare(b.o.name))
      .map(({ o, r }) => ({ ...o, via: r!.via }));
  }, [options, selected, query]);

  function pick(id: string) {
    setSelected((s) => [...s, id]);
    setQuery("");
    setActive(0);
    inputRef.current?.focus();
  }

  function remove(id: string) {
    setSelected((s) => s.filter((x) => x !== id));
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, matches.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      // Enter picks a plant instead of submitting the whole form mid-search.
      if (open && query.trim()) {
        e.preventDefault();
        if (matches[active]) pick(matches[active].id);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && !query && selected.length > 0) {
      setSelected((s) => s.slice(0, -1));
    }
  }

  const showList = open && (matches.length > 0 || query.trim() !== "");
  const activeId = showList && matches[active] ? `${listId}-${matches[active].id}` : undefined;

  return (
    <div className="mt-6">
      {selected.map((id) => (
        <input key={id} type="hidden" name="have" value={id} />
      ))}

      {selected.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-2" aria-label="Plants you're growing">
          {selected.map((id) => (
            <li
              key={id}
              className="have-chip flex items-center gap-2 rounded-[2px] border border-fern py-1.5 pl-3 pr-1.5 text-sm"
            >
              <span aria-hidden className="text-fern">✓</span>
              {byId.get(id)?.name}
              <button
                type="button"
                onClick={() => remove(id)}
                aria-label={`Remove ${byId.get(id)?.name}`}
                className="grid size-5 place-items-center rounded-full text-ink-soft transition-colors hover:bg-fern hover:text-cream focus-visible:outline-2 focus-visible:outline-fern"
              >
                <span aria-hidden className="text-base leading-none">×</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="relative max-w-md">
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={activeId}
          aria-label="Search plants you're already growing"
          autoComplete="off"
          value={query}
          placeholder="Start typing — basil, tomato, tulip…"
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className="w-full border-0 border-b-2 border-ink bg-transparent pb-2 font-serif text-2xl
                     text-ink placeholder:text-ink/30 focus:border-fern focus:outline-none sm:text-3xl"
        />

        {showList && (
          <ul
            id={listId}
            role="listbox"
            className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto border
                       border-rule-strong bg-surface py-1 shadow-[0_12px_30px_-12px_rgb(30_51_38/0.35)]"
          >
            {matches.length === 0 ? (
              <li className="px-4 py-3 text-sm text-ink-soft">No match in our plant list yet.</li>
            ) : (
              matches.map((o, i) => (
                <li
                  key={o.id}
                  id={`${listId}-${o.id}`}
                  role="option"
                  aria-selected={i === active}
                  // mousedown, not click: keeps focus in the box so the list doesn't close first.
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(o.id);
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={`flex cursor-pointer items-baseline justify-between gap-4 px-4 py-2.5 ${
                    i === active ? "bg-now-wash" : ""
                  }`}
                >
                  <span>
                    {o.name}
                    {o.via && <span className="ml-2 text-sm text-ink-soft">“{o.via}”</span>}
                  </span>
                  <span className="shrink-0 font-serif text-xs italic text-ink-soft">{o.latin}</span>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}
