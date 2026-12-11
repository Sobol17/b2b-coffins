<script lang="ts">
	import '../app.css';
	import { Toaster } from '$lib/ui';
	import RefreshIndicator from '$lib/ui/RefreshIndicator.svelte';

	let { children } = $props();
</script>

{@render children()}

<RefreshIndicator />
<Toaster />
