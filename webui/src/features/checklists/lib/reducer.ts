/** Applies one validated change to the saved checklists. Pure: no server imports. Unknown ids and full lists change nothing. */
import { LIMITS, isComplete, type Checklist, type ChecklistStore, type Item } from "./model";
import type { ChecklistChange } from "./schema";

export const emptyStore = (): ChecklistStore => ({ lists: [] });

/** The list a change acts on, if it acts on one. */
export function listIdOf(change: ChecklistChange): string | undefined {
  return change.type === "add-list" ? undefined : change.list;
}

const mapItems = (items: Item[], f: (item: Item) => Item) => items.map(f);

export function applyChecklistChange(store: ChecklistStore, change: ChecklistChange, newId: () => string): ChecklistStore {
  if (change.type === "add-list") {
    if (store.lists.length >= LIMITS.lists) return store;
    const list: Checklist = { id: newId(), title: change.title, run: newId(), finished: 0, sections: [] };
    return { lists: [...store.lists, list] };
  }
  if (change.type === "remove-list") {
    return { lists: store.lists.filter((l) => l.id !== change.list) };
  }
  return { lists: store.lists.map((list) => (list.id === change.list ? applyToList(list, change, newId) : list)) };
}

function applyToList(list: Checklist, change: ChecklistChange, newId: () => string): Checklist {
  switch (change.type) {
    case "rename-list":
      return { ...list, title: change.title };

    case "restart": {
      // A finished run counts once, then every item is unticked and the shape is kept.
      const finished = list.finished + (isComplete(list) ? 1 : 0);
      const untick = (items: Item[]) => mapItems(items, (i) => ({ ...i, done: false }));
      return {
        ...list,
        run: newId(),
        finished,
        sections: list.sections.map((s) => ({
          ...s,
          items: untick(s.items),
          subsections: s.subsections.map((sub) => ({ ...sub, items: untick(sub.items) })),
        })),
      };
    }

    case "add-section":
      if (list.sections.length >= LIMITS.sections) return list;
      return { ...list, sections: [...list.sections, { id: newId(), title: change.title, items: [], subsections: [] }] };

    case "remove-section":
      return { ...list, sections: list.sections.filter((s) => s.id !== change.section) };

    case "add-subsection":
      return {
        ...list,
        sections: list.sections.map((s) =>
          s.id === change.section && s.subsections.length < LIMITS.subsections
            ? { ...s, subsections: [...s.subsections, { id: newId(), title: change.title, items: [] }] }
            : s,
        ),
      };

    case "remove-subsection":
      return {
        ...list,
        sections: list.sections.map((s) => ({ ...s, subsections: s.subsections.filter((sub) => sub.id !== change.subsection) })),
      };

    case "add-item": {
      const newItem: Item = { id: newId(), label: change.label, done: false };
      const add = (items: Item[]) => (items.length < LIMITS.itemsPerGroup ? [...items, newItem] : items);
      return {
        ...list,
        sections: list.sections.map((s) => {
          if (s.id === change.group) return { ...s, items: add(s.items) };
          return {
            ...s,
            subsections: s.subsections.map((sub) => (sub.id === change.group ? { ...sub, items: add(sub.items) } : sub)),
          };
        }),
      };
    }

    case "toggle-item": {
      const set = (items: Item[]) => mapItems(items, (i) => (i.id === change.item ? { ...i, done: change.done } : i));
      return {
        ...list,
        sections: list.sections.map((s) => ({
          ...s,
          items: set(s.items),
          subsections: s.subsections.map((sub) => ({ ...sub, items: set(sub.items) })),
        })),
      };
    }

    case "remove-item": {
      const keep = (items: Item[]) => items.filter((i) => i.id !== change.item);
      return {
        ...list,
        sections: list.sections.map((s) => ({
          ...s,
          items: keep(s.items),
          subsections: s.subsections.map((sub) => ({ ...sub, items: keep(sub.items) })),
        })),
      };
    }

    default:
      // add-list and remove-list are handled by applyChecklistChange before reaching here.
      return list;
  }
}
