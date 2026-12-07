import { error } from "@sveltejs/kit";

import { examplesFor, exampleItems } from "$lib/examples/index.js";

import type { EntryGenerator, PageLoad } from "./$types";

export const entries: EntryGenerator = () =>
  exampleItems().map((item) => ({ item }));

export const load: PageLoad = ({ params }) => {
  if (examplesFor(params.item).length === 0) {
    error(404, `No examples for ${params.item}.`);
  }
  return { item: params.item };
};
