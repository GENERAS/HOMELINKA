"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AccommodationBadge } from "@/components/accommodation-badge";
import { formatDate, formatRwf } from "@/lib/renter";

import { Badge, Card, EmptyState, buttonClass, inputClass } from "../ui";

export type SavedItem = {
  id: string;
  listingId: string | null;
  title: string;
  rent: number | null;
  area: string | null;
  image: string | null;
  note: string | null;
  collectionId: string | null;
  savedAt: string;
  currentStatus: string | null;
  currentAccommodationMode?: string | null;
  currentNightlyRate?: number | null;
};

export type CollectionItem = {
  id: string;
  name: string;
  count: number;
};

function statusTone(status: string | null) {
  if (status === "available") return "teal" as const;
  if (status === "rented") return "coral" as const;
  if (status) return "amber" as const;
  return "gray" as const;
}

export function SavedManager({
  items,
  collections,
  initialCollection,
}: {
  items: SavedItem[];
  collections: CollectionItem[];
  initialCollection: string;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState(initialCollection);
  const [selected, setSelected] = useState<string[]>([]);
  const [newCollection, setNewCollection] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>(
    Object.fromEntries(items.map((item) => [item.id, item.note ?? ""])),
  );
  const [error, setError] = useState<string | null>(null);

  const visible =
    filter === "all"
      ? items
      : items.filter((item) => item.collectionId === filter);

  function toggleCompare(listingId: string) {
    setSelected((current) =>
      current.includes(listingId)
        ? current.filter((item) => item !== listingId)
        : current.length >= 4
          ? current
          : [...current, listingId],
    );
  }

  async function run(
    key: string,
    request: () => Promise<Response>,
    failMessage: string,
  ) {
    setBusy(key);
    setError(null);
    try {
      const response = await request();
      if (!response.ok) {
        setError(failMessage);
        return false;
      }
      router.refresh();
      return true;
    } catch {
      setError(failMessage);
      return false;
    } finally {
      setBusy(null);
    }
  }

  async function createCollection() {
    const name = newCollection.trim();
    if (name.length < 2) {
      setError("Collection names need at least 2 characters.");
      return;
    }
    const ok = await run(
      "create",
      () =>
        fetch("/api/renter/collections", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        }),
      "Could not create that collection.",
    );
    if (ok) setNewCollection("");
  }

  async function saveNote(item: SavedItem) {
    await run(
      `note-${item.id}`,
      () =>
        fetch("/api/renter/saved", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: item.id,
            note: noteDrafts[item.id] ?? "",
          }),
        }),
      "Could not save your note.",
    );
  }

  async function moveTo(item: SavedItem, collectionId: string) {
    await run(
      `move-${item.id}`,
      () =>
        fetch("/api/renter/saved", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: item.id,
            collectionId: collectionId || null,
          }),
        }),
      "Could not move this home.",
    );
  }

  async function remove(item: SavedItem) {
    await run(
      `remove-${item.id}`,
      () =>
        fetch(`/api/renter/saved?id=${encodeURIComponent(item.id)}`, {
          method: "DELETE",
        }),
      "Could not remove this home.",
    );
  }

  async function deleteCollection(collection: CollectionItem) {
    await run(
      `delete-${collection.id}`,
      () =>
        fetch(
          `/api/renter/collections?id=${encodeURIComponent(collection.id)}`,
          { method: "DELETE" },
        ),
      "Could not delete this collection.",
    );
    if (filter === collection.id) setFilter("all");
  }

  async function renameCollection(collection: CollectionItem) {
    const name = window.prompt("New collection name", collection.name)?.trim();
    if (!name || name === collection.name) return;
    await run(
      `rename-${collection.id}`,
      () =>
        fetch("/api/renter/collections", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: collection.id, name }),
        }),
      "Could not rename this collection.",
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={
              "min-h-8 rounded-full px-3 text-xs font-bold " +
              (filter === "all"
                ? "bg-[#087E73] text-white"
                : "border border-[#D9E2DD] bg-white text-[#5C6964]")
            }
          >
            All saved ({items.length})
          </button>
          {collections.map((collection) => (
            <span
              key={collection.id}
              className={
                "inline-flex items-center rounded-full " +
                (filter === collection.id
                  ? "bg-[#087E73] text-white"
                  : "border border-[#D9E2DD] bg-white text-[#5C6964]")
              }
            >
              <button
                type="button"
                onClick={() => setFilter(collection.id)}
                className="min-h-8 rounded-l-full py-1 pl-3 pr-1.5 text-xs font-bold"
              >
                {collection.name} ({collection.count})
              </button>
              <button
                type="button"
                onClick={() => renameCollection(collection)}
                className="px-1 text-xs opacity-70 hover:opacity-100"
                aria-label={`Rename ${collection.name}`}
              >
                edit
              </button>
              <button
                type="button"
                onClick={() => deleteCollection(collection)}
                className="rounded-r-full py-1 pl-1 pr-2.5 text-xs opacity-70 hover:opacity-100"
                aria-label={`Delete ${collection.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={newCollection}
            onChange={(event) => setNewCollection(event.target.value)}
            maxLength={60}
            placeholder="New collection name"
            className={inputClass + " max-w-52"}
          />
          <button
            type="button"
            onClick={createCollection}
            disabled={busy === "create"}
            className={buttonClass}
          >
            Create
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-[#FDECE8] px-3 py-2 text-xs font-semibold text-[#B83824]">
          {error}
        </p>
      )}

      {visible.length === 0 ? (
        <EmptyState
          title={filter === "all" ? "No saved homes yet" : "This collection is empty"}
          description="Save homes from search results or a property page, then organise them into shortlists."
          actionHref="/renter/find"
          actionLabel="Browse homes"
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((item) => {
            const isSelected = Boolean(
              item.listingId && selected.includes(item.listingId),
            );
            return (
              <Card key={item.id} className="flex gap-3">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F1F4F2]">
                  {item.image ? (
                    <Image
                      src={item.image}
                      alt=""
                      fill
                      sizes="96px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="grid h-full place-items-center text-xs font-bold text-[#9AA5A0]">
                      No photo
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        href={item.listingId ? `/listings/${item.listingId}` : "/renter/saved"}
                        className="block truncate text-sm font-black text-[#26332F] hover:text-[#087E73]"
                      >
                        {item.title}
                      </Link>
                      <p className="truncate text-xs text-[#78847F]">
                        {item.area ?? "Area not recorded"}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() =>
                        item.listingId && toggleCompare(item.listingId)
                      }
                      disabled={!item.listingId}
                      aria-label={`Select ${item.title} for comparison`}
                      className="mt-1 h-4 w-4 accent-[#087E73]"
                    />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#26332F]">
                      {formatRwf(
                        item.currentAccommodationMode === "short_stay" &&
                          item.currentNightlyRate != null
                          ? item.currentNightlyRate
                          : (item.rent ?? 0),
                      )}{" "}
                      / {item.currentAccommodationMode === "short_stay" ? "night" : "month"}
                    </span>
                    {item.currentAccommodationMode && (
                      <AccommodationBadge mode={item.currentAccommodationMode} />
                    )}
                    {item.currentStatus && (
                      <Badge tone={statusTone(item.currentStatus)}>
                        {item.currentStatus.replaceAll("_", " ")}
                      </Badge>
                    )}
                    <span className="text-xs text-[#9AA5A0]">
                      Saved {formatDate(item.savedAt)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <select
                      value={item.collectionId ?? ""}
                      onChange={(event) => moveTo(item, event.target.value)}
                      className="min-h-8 rounded-lg border border-[#D9E2DD] bg-white px-2 text-xs text-[#5C6964]"
                      aria-label="Collection"
                    >
                      <option value="">No collection</option>
                      {collections.map((collection) => (
                        <option key={collection.id} value={collection.id}>
                          {collection.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      disabled={busy === `remove-${item.id}`}
                      className="min-h-8 rounded-lg px-2 text-xs font-bold text-[#B83824] hover:bg-[#FDECE8]"
                    >
                      Remove
                    </button>
                  </div>

                  <div className="mt-2 flex gap-1.5">
                    <input
                      value={noteDrafts[item.id] ?? ""}
                      onChange={(event) =>
                        setNoteDrafts((current) => ({
                          ...current,
                          [item.id]: event.target.value,
                        }))
                      }
                      maxLength={2000}
                      placeholder="Add a private note…"
                      className="min-h-8 w-full rounded-lg border border-[#E5EAE7] bg-[#F9FAF9] px-2 text-xs outline-none focus:border-[#087E73]"
                    />
                    <button
                      type="button"
                      onClick={() => saveNote(item)}
                      disabled={busy === `note-${item.id}`}
                      className="shrink-0 rounded-lg border border-[#D9E2DD] px-2 text-xs font-bold text-[#26332F] hover:border-[#087E73]"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {selected.length > 0 && (
        <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#087E73] bg-white p-3 shadow-lg md:bottom-4">
          <p className="text-xs font-bold text-[#26332F]">
            {selected.length} selected · choose up to 4
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSelected([])}
              className="min-h-9 rounded-lg px-3 text-xs font-bold text-[#78847F]"
            >
              Clear
            </button>
            <Link
              href={`/renter/compare?ids=${selected.join(",")}`}
              className="inline-flex min-h-9 items-center rounded-lg bg-[#087E73] px-3 text-xs font-bold text-white"
            >
              Compare selected
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
