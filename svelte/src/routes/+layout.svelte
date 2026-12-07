<script lang="ts">
  import "../app.css";

  let { children } = $props();

  let dark = $state(false);

  $effect(() => {
    document.documentElement.classList.toggle("dark", dark);
  });
</script>

<main class="mx-auto grid max-w-3xl gap-10 px-4 py-12">
  <header class="flex items-center justify-between gap-4">
    <a class="text-2xl font-semibold" href="/">audiocn for Svelte</a>
    <button
      class="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
      onclick={() => (dark = !dark)}
      type="button"
    >
      {dark ? "Light" : "Dark"}
    </button>
  </header>
  {@render children?.()}
</main>
