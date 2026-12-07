<script lang="ts">
  import { examplesFor } from "$lib/examples/index.js";

  let { data } = $props();

  const examples = $derived(examplesFor(data.item));
</script>

<svelte:head>
  <title>{data.item} · audiocn for Svelte</title>
</svelte:head>

<div class="grid gap-10">
  <h1 class="text-xl font-semibold">{data.item}</h1>
  {#each examples as example (example.name)}
    <section class="grid gap-3" data-example={example.name}>
      <h2 class="text-sm font-medium">{example.name}</h2>
      <div
        class="flex min-h-32 items-center justify-center rounded-lg border p-8"
      >
        <example.component />
      </div>
    </section>
  {/each}
</div>
