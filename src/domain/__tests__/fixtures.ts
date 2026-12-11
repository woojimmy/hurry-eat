import { DEFAULT_SECTIONS } from "@/db/migrations";
import { SEEDS } from "@/e2e/seedData";

import type { Item, Section } from "../types";

export const TODAY = "2026-11-05";

export const sections: Section[] = DEFAULT_SECTIONS.map((s, i) => ({ id: i + 1, sort_order: i, ...s }));

export function makeItem(over: Partial<Item> & Pick<Item, "id" | "name">): Item {
  return {
    brand: null,
    quantity: 1,
    remaining: 1,
    status: "active",
    done_at: null,
    section_id: 1,
    expiry_date: null,
    expiry_type: "use_by",
    manufactured_date: null,
    my_deadline: null,
    stored_since: TODAY,
    date_source: "manual",
    created_at: "",
    updated_at: "",
    ...over,
  };
}

export const basicItems: Item[] = SEEDS.basic.map((s, i) =>
  makeItem({
    id: i + 1,
    name: s.name,
    section_id: sections.find((x) => x.name === s.section)!.id,
    expiry_date: s.expiry_date,
    quantity: s.quantity,
    remaining: s.quantity,
    stored_since: s.stored_since ?? TODAY,
  }),
);
