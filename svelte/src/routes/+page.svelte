<script lang="ts">
  import { examplesFor, exampleItems } from "$lib/examples/index.js";
</script>

<svelte:head>
  <title>audiocn for Svelte</title>
</svelte:head>

<div class="grid gap-6">
  <p class="text-sm text-muted-foreground">
    The Svelte 5 port of audiocn. Pick a component to see its examples.
  </p>
  <ul class="grid gap-2 sm:grid-cols-2">
    {#each exampleItems() as item (item)}
      <li>
        <a
          class="flex items-center justify-between rounded-lg border px-4 py-3 text-sm hover:bg-muted"
          href="/{item}"
        >
          <span class="font-medium">{item}</span>
          <span class="text-muted-foreground">
            {examplesFor(item).length} examples
          </span>
        </a>
      </li>
    {/each}
  </ul>
</div>
