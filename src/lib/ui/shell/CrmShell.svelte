<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import LogOutIcon from '@lucide/svelte/icons/log-out';
	import type { Snippet } from 'svelte';
	import * as Breadcrumb from '../base/breadcrumb/index.js';
	import { Separator } from '../base/separator/index.js';
	import * as Sidebar from '../base/sidebar/index.js';
	import BrandMark from '../BrandMark.svelte';
	import InstallBanner from '../InstallBanner.svelte';
	import CrmBottomBar from './CrmBottomBar.svelte';
	import CrmSidebarLink from './CrmSidebarLink.svelte';
	import { groupLinks } from './groups';
	import type { ShellLink } from './types';

	/*
	 * CRM shell: a grouped sidebar that folds to icons on a desktop and opens as a sheet on a phone,
	 * plus a thin bar with the fold button, the place in the app and the bell. Links without a group
	 * are account links and sit in the footer next to the name.
	 */
	let {
		title,
		userName,
		roles,
		links,
		sidebarOpen = true,
		bell,
		children
	}: {
		title: string;
		userName: string;
		roles: readonly string[];
		links: readonly ShellLink[];
		sidebarOpen?: boolean;
		bell?: Snippet | undefined;
		children: Snippet;
	} = $props();

	const groups = $derived(groupLinks(links));
	const accountLinks = $derived(links.filter((link) => link.group === undefined));

	// The deepest link that prefixes the path wins, so /crm/settings/users does not light Настройки.
	const current = $derived.by(() => {
		const registry = resolve('/crm/requests');
		const pathname = page.url.pathname;
		const path =
			pathname === registry || pathname.startsWith(`${registry}/`)
				? resolve('/crm/board')
				: pathname;
		return links
			.filter((link) => path === link.href || path.startsWith(`${link.href}/`))
			.reduce<ShellLink | undefined>(
				(best, link) => (best === undefined || link.href.length > best.href.length ? link : best),
				undefined
			);
	});
</script>

<Sidebar.Provider open={sidebarOpen} data-crm-shell>
	<Sidebar.Root variant="inset" collapsible="icon">
		<Sidebar.Header
			class="h-14 flex-row items-center gap-2.5 px-3 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
		>
			<BrandMark class="size-8" />
			<strong class="truncate text-base font-semibold group-data-[collapsible=icon]:hidden">
				{title}
			</strong>
		</Sidebar.Header>

		<Sidebar.Content>
			<nav aria-label="Разделы">
				{#each groups as group (group.name)}
					<Sidebar.Group>
						<Sidebar.GroupLabel>{group.name}</Sidebar.GroupLabel>
						<Sidebar.GroupContent>
							<Sidebar.Menu>
								{#each group.items as link (link.href)}
									<CrmSidebarLink {link} active={current?.href === link.href} />
								{/each}
							</Sidebar.Menu>
						</Sidebar.GroupContent>
					</Sidebar.Group>
				{/each}
			</nav>
		</Sidebar.Content>

		<Sidebar.Footer class="border-t border-sidebar-border">
			<div class="px-2 py-1 leading-tight group-data-[collapsible=icon]:hidden">
				<div data-testid="actor-name" class="truncate text-sm font-medium">{userName}</div>
				<div data-testid="actor-roles" class="truncate text-xs text-fg-muted">
					{roles.join(', ')}
				</div>
			</div>
			<Sidebar.Menu>
				{#each accountLinks as link (link.href)}
					<CrmSidebarLink {link} active={current?.href === link.href} />
				{/each}
				<Sidebar.MenuItem>
					<form method="POST" action="/logout">
						<Sidebar.MenuButton
							tooltipContent="Выйти"
							class="h-11 rounded-inset text-fg-muted md:h-9"
						>
							{#snippet child({ props })}
								<button {...props} type="submit">
									<LogOutIcon aria-hidden="true" />
									<span>Выйти</span>
								</button>
							{/snippet}
						</Sidebar.MenuButton>
					</form>
				</Sidebar.MenuItem>
			</Sidebar.Menu>
		</Sidebar.Footer>
		<Sidebar.Rail />
	</Sidebar.Root>

	<Sidebar.Inset
		class="min-w-0 bg-card md:border md:border-border md:has-data-[slot=install-banner]:mt-0! md:has-data-[slot=install-banner]:rounded-t-none! md:has-data-[slot=install-banner]:border-t-0"
	>
		<InstallBanner />
		<header
			class="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4 md:top-2 md:h-12 md:rounded-t-xl lg:px-6 md:[[data-slot=install-banner]+&]:top-0 md:[[data-slot=install-banner]+&]:rounded-t-none"
		>
			<!-- On a phone the tab bar opens the sheet: a second button for it would only crowd the bar. -->
			<Sidebar.Trigger class="hidden md:inline-flex" />
			<Separator orientation="vertical" class="hidden data-[orientation=vertical]:h-4 md:block" />
			<Breadcrumb.Root class="min-w-0 flex-1" data-testid="shell-place">
				<Breadcrumb.List class="min-w-0 flex-nowrap">
					{#if current?.group}
						<Breadcrumb.Item class="hidden shrink-0 sm:inline-flex">{current.group}</Breadcrumb.Item
						>
						<Breadcrumb.Separator class="hidden sm:inline-flex" />
					{/if}
					<Breadcrumb.Item class="min-w-0">
						<Breadcrumb.Page class="truncate font-medium">{current?.label ?? title}</Breadcrumb.Page
						>
					</Breadcrumb.Item>
				</Breadcrumb.List>
			</Breadcrumb.Root>
			{@render bell?.()}
		</header>

		<!-- Sidebar.Inset is the main landmark already: a page holds one. -->
		<!-- The phone tab bar is fixed: the page keeps its last lines above it. -->
		<div
			class="@container/main mx-auto w-full max-w-shell min-w-0 flex-1 px-4 py-4 pb-[calc(var(--shell-bottom-inset)+1rem)] lg:px-6 lg:py-6"
		>
			{@render children()}
		</div>
		<CrmBottomBar {links} {current} />
	</Sidebar.Inset>
</Sidebar.Provider>
