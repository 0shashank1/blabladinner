"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreHorizontal } from "lucide-react";
import {
  useAddItem,
  useAddSection,
  useCloneMenu,
  useDeleteItem,
  useDeleteSection,
  useMenu,
  useMenuAction,
  useReorderMenu,
  useUpdateItem,
  useUpdateSection,
  type Menu,
  type MenuItem,
  type MenuSection,
} from "@/features/host/api";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Alert } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";

type CourseType = NonNullable<NonNullable<Menu["sections"]>[number]["courseType"]>;
type SpiceLevel = NonNullable<NonNullable<NonNullable<Menu["sections"]>[number]["items"]>[number]["spiceLevel"]>;

type UiItem = {
  id: string;
  name: string;
  description: string;
  dietaryTags: string[];
  allergens: string[];
  spiceLevel: SpiceLevel;
  displayOrder: number;
  noAllergens: boolean;
};

type UiSection = {
  id: string;
  name: string;
  courseType: CourseType;
  description: string;
  displayOrder: number;
  items: UiItem[];
};

const courseTypes: CourseType[] = ["STARTER", "MAIN", "DESSERT", "BEVERAGE", "OTHER"];
const spiceLevels: SpiceLevel[] = ["NONE", "MILD", "MEDIUM", "HOT"];
const commonDietaryTags = ["vegetarian", "vegan", "gluten-free", "halal", "dairy-free"];
const commonAllergens = ["gluten", "dairy", "sesame", "nuts", "soy", "eggs"];

const MAX_SECTIONS = 10;
const MAX_ITEMS = 20;

export function MenuEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: menu, isLoading, error, refetch } = useMenu(id);
  if (isLoading) return <EditorSkeleton />;
  if (error || !menu) {
    return (
      <main className="container-content py-10">
        <Alert variant="danger" title="Couldn't load menu" description="The menu may have been removed." />
        <div className="mt-4"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div>
      </main>
    );
  }
  return <MenuEditorForm key={menu.id} menu={menu} />;
}

function MenuEditorForm({ menu }: { menu: Menu }) {
  const router = useRouter();
  const menuId = menu.id ?? "";
  const [sections, setSections] = useState<UiSection[]>(() => toUiSections(menu.sections));
  const [error, setError] = useState<string | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [cloneTitle, setCloneTitle] = useState(`${menu.title ?? "Menu"} (copy)`);
  const [newSections, setNewSections] = useState<Record<string, string>>({});
  const [newItems, setNewItems] = useState<Record<string, string>>({});
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  const addSection = useAddSection();
  const addItem = useAddItem();
  const updateSection = useUpdateSection();
  const updateItem = useUpdateItem();
  const deleteSection = useDeleteSection();
  const deleteItem = useDeleteItem();
  const reorder = useReorderMenu();
  const menuAction = useMenuAction();
  const clone = useCloneMenu();

  const sortedSections = [...sections].sort((a, b) => a.displayOrder - b.displayOrder);
  const canActivate = sortedSections.length > 0 && sortedSections.every((s) => s.items.length > 0);

  const applyMenu = (updated: Menu) => setSections(toUiSections(updated.sections));
  const showError = (cause: unknown) => setError(messageForError(parseProblem(cause)).message);

  const run = async (fn: () => Promise<Menu>) => {
    setError(null);
    try {
      applyMenu(await fn());
    } catch (cause) {
      showError(cause);
    }
  };

  const onSectionDragEnd = async (event: DragEndEvent) => {
    const before = sections;
    const activeIndex = sortedSections.findIndex((s) => s.id === event.active.id);
    const overIndex = sortedSections.findIndex((s) => s.id === event.over?.id);
    if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return;
    const moved = arrayMove(sortedSections, activeIndex, overIndex).map((s, i) => ({ ...s, displayOrder: i + 1 }));
    setSections(moved);
    try {
      await reorder.mutateAsync({ menuId, body: { sections: moved.map((s) => ({ sectionId: s.id, displayOrder: s.displayOrder, items: s.items.map((it, i) => ({ itemId: it.id, displayOrder: i + 1 })) })) } });
    } catch (cause) {
      setSections(before);
      showError(cause);
    }
  };

  const onItemDragEnd = async (sectionId: string, event: DragEndEvent) => {
    const before = sections;
    const section = sections.find((s) => s.id === sectionId);
    if (!section) return;
    const activeIndex = section.items.findIndex((it) => it.id === event.active.id);
    const overIndex = section.items.findIndex((it) => it.id === event.over?.id);
    if (activeIndex < 0 || overIndex < 0 || activeIndex === overIndex) return;
    const items = arrayMove(section.items, activeIndex, overIndex).map((it, i) => ({ ...it, displayOrder: i + 1 }));
    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, items } : s)));
    try {
      await reorder.mutateAsync({
        menuId,
        body: { sections: sortedSections.map((s) => ({ sectionId: s.id, displayOrder: s.displayOrder, items: (s.id === sectionId ? items : s.items).map((it, i) => ({ itemId: it.id, displayOrder: i + 1 })) })) },
      });
    } catch (cause) {
      setSections(before);
      showError(cause);
    }
  };

  if (!menuId) return <main className="container-content py-10"><Alert variant="danger" title="Menu unavailable" description="This menu has no id." /></main>;

  return (
    <main className="container-content py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="type-subhead text-text-secondary">Host · Menus</p>
          <h1 className="type-title-1 text-text mt-2">{menu.title ?? "Untitled menu"}</h1>
          <p className="type-subhead text-text-secondary mt-2">{menu.status ?? "DRAFT"}{menu.version ? ` · version ${menu.version}` : ""} · {sortedSections.length} courses</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" href="/host">Back to dashboard</Button>
          <Button
            loading={menuAction.isPending && menuAction.variables?.action === "activate"}
            disabled={!canActivate || menu.status === "ACTIVE"}
            onClick={() => void run(() => menuAction.mutateAsync({ menuId, action: "activate" }))}
          >
            Activate
          </Button>
          <div className="relative">
            <Button variant="secondary" aria-label="More menu actions" onClick={() => setOverflow((v) => !v)} icon={<MoreHorizontal className="size-4" strokeWidth={1.5} />}>More</Button>
            {overflow ? (
              <div className="absolute right-0 z-20 mt-2 w-56 rounded-[var(--r-lg)] border border-separator bg-surface p-2 shadow-[var(--shadow-2)]">
                {menu.status === "ACTIVE" ? (
                  <button type="button" className="block w-full rounded-[var(--r-md)] px-3 py-2 text-left type-subhead hover:bg-bg-subtle" onClick={() => void run(() => menuAction.mutateAsync({ menuId, action: "archive" }))}>Archive menu</button>
                ) : null}
                <button type="button" className="block w-full rounded-[var(--r-md)] px-3 py-2 text-left type-subhead hover:bg-bg-subtle" onClick={() => setOverflow(false)}>Clone menu</button>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {!canActivate ? <div className="mt-5"><Alert variant="info" title="Not ready to activate" description="Add at least one dish to every course to activate this menu." /></div> : null}
      {error ? <div className="mt-5"><Alert variant="danger" title="Couldn't save menu" description={error} /></div> : null}
      <p className="type-footnote text-text-secondary mt-5">Dinners that are already published keep the menu they were published with.</p>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => void onSectionDragEnd(event)}>
        <SortableContext items={sortedSections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div className="mt-6 space-y-4">
            {sortedSections.map((section) => (
              <SortableSection
                key={section.id}
                section={section}
                disabled={sortedSections.length >= MAX_SECTIONS}
                onPatch={(patch) => setSections((prev) => prev.map((s) => (s.id === section.id ? { ...s, ...patch } : s)))}
                onSave={async () => {
                  setError(null);
                  try {
                    applyMenu(await updateSection.mutateAsync({ menuId, sectionId: section.id, body: { name: section.name, courseType: section.courseType, description: section.description } }));
                  } catch (cause) { showError(cause); }
                }}
                onDelete={() => void run(() => deleteSection.mutateAsync({ menuId, sectionId: section.id }))}
                onItemPatch={(itemId, patch) => setSections((prev) => prev.map((s) => (s.id === section.id ? { ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) } : s)))}
                onItemSave={async (item) => {
                  setError(null);
                  try {
                    applyMenu(await updateItem.mutateAsync({ menuId, sectionId: section.id, itemId: item.id, body: { name: item.name, description: item.description, dietaryTags: item.dietaryTags, allergens: item.allergens, spiceLevel: item.spiceLevel } }));
                  } catch (cause) { showError(cause); }
                }}
                onItemDelete={(itemId) => void run(() => deleteItem.mutateAsync({ menuId, sectionId: section.id, itemId }))}
                onItemDragEnd={(event) => void onItemDragEnd(section.id, event)}
                newItem={newItems[section.id] ?? ""}
                onNewItemChange={(value) => setNewItems((prev) => ({ ...prev, [section.id]: value }))}
                onAddItem={() => void run(async () => {
                  const name = (newItems[section.id] ?? "").trim();
                  if (!name) return menu;
                  if (section.items.some((it) => it.name.toLowerCase() === name.toLowerCase())) { setError("Each dish needs a unique name."); return menu; }
                  setNewItems((prev) => ({ ...prev, [section.id]: "" }));
                  return addItem.mutateAsync({ menuId, sectionId: section.id, body: { name, dietaryTags: [], allergens: [], spiceLevel: "NONE" } });
                })}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {sortedSections.length >= MAX_SECTIONS ? (
        <p className="type-footnote text-text-secondary mt-4">You can add up to 10 courses to a menu.</p>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <input
            aria-label="New course name"
            value={newSections[menuId] ?? ""}
            onChange={(e) => setNewSections((prev) => ({ ...prev, [menuId]: e.target.value }))}
            placeholder="New course name"
            className="min-h-11 flex-1 rounded-[var(--r-md)] bg-bg-subtle px-4 type-subhead"
          />
          <Button
            variant="secondary"
            onClick={() => void run(async () => {
              const name = (newSections[menuId] ?? "").trim();
              if (!name) return menu;
              setNewSections((prev) => ({ ...prev, [menuId]: "" }));
              return addSection.mutateAsync({ menuId, body: { name, courseType: "MAIN", items: [] } });
            })}
          >
            Add course
          </Button>
        </div>
      )}

      {overflow ? (
        <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-5">
          <h2 className="type-title-3 text-text">Clone menu</h2>
          <p className="type-subhead text-text-secondary mt-2">Create a separate draft you can edit before activating.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <input aria-label="Clone title" value={cloneTitle} onChange={(e) => setCloneTitle(e.target.value)} className="min-h-11 flex-1 rounded-[var(--r-md)] bg-bg-subtle px-4" />
            <Button
              loading={clone.isPending}
              disabled={!cloneTitle.trim()}
              onClick={async () => {
                setError(null);
                try {
                  const cloned = await clone.mutateAsync({ menuId, body: { title: cloneTitle.trim() } });
                  setOverflow(false);
                  router.push(`/host/menus/${cloned.id}`);
                } catch (cause) { showError(cause); }
              }}
            >
              Clone menu
            </Button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

function SortableSection({
  section,
  disabled,
  onPatch,
  onSave,
  onDelete,
  onItemPatch,
  onItemSave,
  onItemDelete,
  onItemDragEnd,
  newItem,
  onNewItemChange,
  onAddItem,
}: {
  section: UiSection;
  disabled: boolean;
  onPatch: (patch: Partial<UiSection>) => void;
  onSave: () => Promise<void>;
  onDelete: () => void;
  onItemPatch: (itemId: string, patch: Partial<UiItem>) => void;
  onItemSave: (item: UiItem) => Promise<void>;
  onItemDelete: (itemId: string) => void;
  onItemDragEnd: (event: DragEndEvent) => void;
  newItem: string;
  onNewItemChange: (value: string) => void;
  onAddItem: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: section.id });
  const sensors = useSensors(useSensor(PointerSensor), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`rounded-[var(--r-xl)] border border-separator bg-surface p-5 ${isDragging ? "opacity-70" : ""}`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <button type="button" aria-label={`Reorder ${section.name || "course"}`} className="mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-bg-subtle" {...attributes} {...listeners}>
          <GripVertical className="size-5" strokeWidth={1.5} />
        </button>
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <label className="block"><span className="type-footnote text-text-secondary">Course name</span>
            <input value={section.name} onChange={(e) => onPatch({ name: e.target.value })} className="mt-1 min-h-11 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
          </label>
          <label className="block"><span className="type-footnote text-text-secondary">Course type</span>
            <select value={section.courseType} onChange={(e) => onPatch({ courseType: e.target.value as CourseType })} className="mt-1 min-h-11 w-full rounded-[var(--r-md)] bg-bg-subtle px-4">
              {courseTypes.map((type) => <option key={type} value={type}>{type.toLowerCase()}</option>)}
            </select>
          </label>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => void onSave()}>Save course</Button>
          <Button size="sm" variant="tertiary" onClick={onDelete}>Remove</Button>
        </div>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onItemDragEnd}>
        <SortableContext items={section.items.map((it) => it.id)} strategy={verticalListSortingStrategy}>
          <div className="mt-4 space-y-3">
            {section.items.map((item) => (
              <SortableItem key={item.id} item={item} onPatch={(patch) => onItemPatch(item.id, patch)} onSave={() => onItemSave(item)} onDelete={() => onItemDelete(item.id)} />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="mt-4 flex flex-wrap gap-2">
        <input
          aria-label={`Add dish to ${section.name || "course"}`}
          value={newItem}
          onChange={(e) => onNewItemChange(e.target.value)}
          placeholder="Add dish name"
          className="min-h-11 flex-1 rounded-[var(--r-md)] bg-bg-subtle px-4 type-subhead"
        />
        <Button size="sm" variant="secondary" disabled={disabled || section.items.length >= MAX_ITEMS || section.items.some((it) => it.name.toLowerCase() === newItem.trim().toLowerCase())} onClick={onAddItem}>Add dish</Button>
      </div>
      {section.items.length >= MAX_ITEMS ? <p className="type-footnote text-text-secondary mt-2">A course can have up to 20 dishes.</p> : null}
    </div>
  );
}

function SortableItem({ item, onPatch, onSave, onDelete }: { item: UiItem; onPatch: (patch: Partial<UiItem>) => void; onSave: () => Promise<void>; onDelete: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [tagInput, setTagInput] = useState("");
  const [allergenInput, setAllergenInput] = useState("");
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={`rounded-[var(--r-lg)] bg-bg-subtle p-4 ${isDragging ? "opacity-70" : ""}`}>
      <div className="flex flex-wrap items-start gap-3">
        <button type="button" aria-label={`Reorder ${item.name || "dish"}`} className="mt-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-text-secondary hover:bg-surface" {...attributes} {...listeners}>
          <GripVertical className="size-5" strokeWidth={1.5} />
        </button>
        <div className="grid flex-1 gap-3 sm:grid-cols-2">
          <label className="block"><span className="type-footnote text-text-secondary">Dish name</span>
            <input value={item.name} onChange={(e) => onPatch({ name: e.target.value })} className="mt-1 min-h-11 w-full rounded-[var(--r-md)] bg-surface px-4" />
          </label>
          <label className="block"><span className="type-footnote text-text-secondary">Spice level</span>
            <select value={item.spiceLevel} onChange={(e) => onPatch({ spiceLevel: e.target.value as SpiceLevel })} className="mt-1 min-h-11 w-full rounded-[var(--r-md)] bg-surface px-4">
              {spiceLevels.map((level) => <option key={level} value={level}>{level.toLowerCase()}</option>)}
            </select>
          </label>
          <label className="block sm:col-span-2"><span className="type-footnote text-text-secondary">Description</span>
            <input value={item.description} onChange={(e) => onPatch({ description: e.target.value })} className="mt-1 min-h-11 w-full rounded-[var(--r-md)] bg-surface px-4" />
          </label>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => void onSave()}>Save dish</Button>
          <Button size="sm" variant="tertiary" onClick={onDelete}>Remove</Button>
        </div>
      </div>

      <div className="mt-4">
        <p className="type-footnote text-text-secondary">Dietary tags</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {commonDietaryTags.map((tag) => (
            <Chip key={tag} selected={item.dietaryTags.includes(tag)} onClick={() => onPatch({ dietaryTags: toggle(item.dietaryTags, tag) })}>{tag}</Chip>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input aria-label="Custom dietary tag" value={tagInput} onChange={(e) => setTagInput(e.target.value)} placeholder="Custom tag" className="min-h-10 flex-1 rounded-[10px] bg-surface px-3 type-footnote" />
          <Button size="sm" variant="secondary" onClick={() => { const tag = tagInput.trim(); if (tag) { onPatch({ dietaryTags: Array.from(new Set([...item.dietaryTags, tag])) }); setTagInput(""); } }}>Add tag</Button>
        </div>
      </div>

      <div className="mt-4">
        <p className="type-footnote text-text-secondary">Allergens</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Chip selected={item.noAllergens} onClick={() => onPatch({ noAllergens: true, allergens: [] })}>No common allergens</Chip>
          {commonAllergens.map((allergen) => (
            <Chip key={allergen} selected={item.allergens.includes(allergen)} onClick={() => onPatch({ noAllergens: false, allergens: toggle(item.allergens, allergen) })}>{allergen}</Chip>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input aria-label="Custom allergen" value={allergenInput} onChange={(e) => setAllergenInput(e.target.value)} placeholder="Custom allergen" className="min-h-10 flex-1 rounded-[10px] bg-surface px-3 type-footnote" />
          <Button size="sm" variant="secondary" onClick={() => { const allergen = allergenInput.trim(); if (allergen) { onPatch({ noAllergens: false, allergens: Array.from(new Set([...item.allergens, allergen])) }); setAllergenInput(""); } }}>Add allergen</Button>
        </div>
      </div>
    </div>
  );
}

function toggle(values: string[], value: string) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

function toUiSections(sections: MenuSection[] | undefined): UiSection[] {
  return (sections ?? []).map((section, sIndex) => ({
    id: section.id ?? `section-${sIndex}`,
    name: section.name ?? "",
    courseType: section.courseType ?? "MAIN",
    description: section.description ?? "",
    displayOrder: section.displayOrder ?? sIndex + 1,
    items: (section.items ?? []).map((item: MenuItem, iIndex) => ({
      id: item.id ?? `item-${sIndex}-${iIndex}`,
      name: item.name ?? "",
      description: item.description ?? "",
      dietaryTags: item.dietaryTags ?? [],
      allergens: item.allergens ?? [],
      spiceLevel: item.spiceLevel ?? "NONE",
      displayOrder: item.displayOrder ?? iIndex + 1,
      noAllergens: (item.allergens ?? []).length === 0,
    })),
  }));
}

function EditorSkeleton() {
  return (
    <main className="container-content py-10">
      <Skeleton className="h-6 w-40" />
      <Skeleton className="h-12 w-80 mt-3" />
      <div className="mt-8 space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-[var(--r-xl)]" />)}</div>
    </main>
  );
}
