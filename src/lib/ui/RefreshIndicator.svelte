<script lang="ts">
	import { afterNavigate, invalidateAll } from '$app/navigation';
	import { onMount } from 'svelte';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import { toast } from './toast.svelte';

	const threshold = 72;
	let origin: { x: number; y: number } | null = null;
	let distance = $state(0);
	let refreshing = $state(false);
	let dirty = new WeakSet<HTMLFormElement>();

	afterNavigate(() => {
		dirty = new WeakSet();
		origin = null;
		distance = 0;
	});

	function rememberEdit(event: Event): void {
		const target = event.target;
		if (!(target instanceof Element)) return;
		const form = target.closest('form');
		if (form && form.method !== 'get') dirty.add(form);
	}

	function rememberChoice(event: MouseEvent): void {
		const target = event.target;
		if (
			target instanceof Element &&
			target.closest(
				'[data-slot="select-trigger"], [role="combobox"], [data-slot="popover-trigger"], [role="checkbox"], button[type="button"]'
			)
		)
			rememberEdit(event);
	}

	function start(event: TouchEvent): void {
		origin = null;
		distance = 0;
		const point = event.touches[0];
		if (!point || event.touches.length !== 1 || refreshing || window.scrollY > 0) return;
		if (Array.from(document.forms).some((form) => dirty.has(form))) return;
		const target = event.target;
		if (
			!(target instanceof Element) ||
			target.closest(
				'input, textarea, select, [contenteditable], [role="dialog"], [role="listbox"], [role="menu"]'
			)
		)
			return;
		for (let element: Element | null = target; element; element = element.parentElement)
			if (element.scrollTop > 0) return;
		origin = { x: point.clientX, y: point.clientY };
	}

	function move(event: TouchEvent): void {
		if (!origin) return;
		const point = event.touches[0];
		if (!point || event.touches.length !== 1 || window.scrollY > 0) {
			cancel();
			return;
		}
		const slide = point.clientY - origin.y;
		const across = Math.abs(point.clientX - origin.x);
		if ((across > 12 && across > slide) || slide < -12) {
			cancel();
			return;
		}
		if (slide <= 12) return;
		if (event.cancelable) event.preventDefault();
		distance = Math.min(slide, threshold * 1.5);
	}

	onMount(() => {
		const saved = (event: Event) => {
			if (event.target instanceof HTMLFormElement) dirty.delete(event.target);
		};
		window.addEventListener('touchmove', move, { passive: false });
		window.addEventListener('app:form-saved', saved);
		return () => {
			window.removeEventListener('touchmove', move);
			window.removeEventListener('app:form-saved', saved);
		};
	});

	function cancel(): void {
		origin = null;
		distance = 0;
	}

	async function end(): Promise<void> {
		const ready = origin !== null && distance >= threshold;
		cancel();
		if (!ready || refreshing) return;
		refreshing = true;
		try {
			await invalidateAll();
		} catch {
			toast.error('Не удалось обновить страницу. Попробуйте ещё раз.');
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:window
	ontouchstart={start}
	ontouchend={end}
	ontouchcancel={cancel}
	oninput={rememberEdit}
	onchange={rememberEdit}
	onclick={rememberChoice}
	onreset={(event) => {
		if (event.target instanceof HTMLFormElement) dirty.delete(event.target);
	}}
/>

{#if refreshing || distance > 12}
	<div
		class="pointer-events-none fixed inset-x-0 top-[env(safe-area-inset-top)] z-40 mx-auto mt-3 flex w-fit items-center gap-2 rounded-pill bg-surface-raised px-3 py-2 text-sm text-fg shadow-overlay"
		role="status"
	>
		<RefreshCw class={['size-4', refreshing && 'motion-safe:animate-spin']} aria-hidden="true" />
		{refreshing
			? 'Обновление…'
			: distance >= threshold
				? 'Отпустите для обновления'
				: 'Потяните вниз'}
	</div>
{/if}
