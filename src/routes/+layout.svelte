<script lang="ts">
	import '../app.css';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';

	let { children, data }: { children: Snippet; data: LayoutData } = $props();

	type SidebarMode = 'expanded' | 'minimized' | 'hidden';
	const STORAGE_KEY = 'backoffice_sidebar_mode';

	let sidebarMode = $state<SidebarMode>('expanded');

	$effect(() => {
		try {
			const saved = window.localStorage.getItem(STORAGE_KEY);
			if (saved === 'expanded' || saved === 'minimized' || saved === 'hidden') {
				sidebarMode = saved;
			}
		} catch {
			// ignorar si localStorage no está disponible
		}
	});

	function setSidebarMode(mode: SidebarMode) {
		sidebarMode = mode;
		try {
			window.localStorage.setItem(STORAGE_KEY, mode);
		} catch {
			// ignorar
		}
	}

	const navItems = [
		{ href: '/', label: 'Inicio', icon: 'home', exact: true },
		{ href: '/citas', label: 'Citas', icon: 'calendar', exact: false },
		{ href: '/empleados', label: 'Empleados', icon: 'users', exact: false },
		{ href: '/clientes', label: 'Clientes', icon: 'building', exact: false },
		{ href: '/herramientas', label: 'Herramientas', icon: 'wrench', exact: false }
	] as const;

	function isActive(href: string, exact: boolean): boolean {
		if (exact) return page.url.pathname === href;
		return page.url.pathname === href || page.url.pathname.startsWith(`${href}/`);
	}
</script>

<div class={`app-shell sidebar-${sidebarMode}`}>
	<aside class="sidebar" aria-label="Menú lateral" aria-hidden={sidebarMode === 'hidden'}>
		<div class="sidebar-top">
			<a href={resolve('/')} class="sidebar-brand" title="Backoffice">
				<span class="sidebar-brand-mark" aria-hidden="true">B</span>
				{#if sidebarMode === 'expanded'}
					<span class="sidebar-brand-text">Backoffice</span>
				{/if}
			</a>

			<div class="sidebar-mode-controls" role="group" aria-label="Tamaño del menú lateral">
				<button
					type="button"
					class="mode-btn"
					class:is-active={sidebarMode === 'expanded'}
					onclick={() => setSidebarMode('expanded')}
					title="Expandir menú"
					aria-label="Expandir menú"
					aria-pressed={sidebarMode === 'expanded'}
				>
					<svg
						viewBox="0 0 20 20"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="1.8"
					>
						<rect x="2.5" y="3.5" width="15" height="13" rx="2" />
						<line x1="8" y1="3.5" x2="8" y2="16.5" />
					</svg>
				</button>
				<button
					type="button"
					class="mode-btn"
					class:is-active={sidebarMode === 'minimized'}
					onclick={() => setSidebarMode('minimized')}
					title="Minimizar menú (solo íconos)"
					aria-label="Minimizar menú"
					aria-pressed={sidebarMode === 'minimized'}
				>
					<svg
						viewBox="0 0 20 20"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="1.8"
					>
						<rect x="2.5" y="3.5" width="15" height="13" rx="2" />
						<line x1="5.8" y1="3.5" x2="5.8" y2="16.5" />
					</svg>
				</button>
				<button
					type="button"
					class="mode-btn"
					class:is-active={sidebarMode === 'hidden'}
					onclick={() => setSidebarMode('hidden')}
					title="Ocultar menú"
					aria-label="Ocultar menú"
					aria-pressed={sidebarMode === 'hidden'}
				>
					<svg
						viewBox="0 0 20 20"
						width="15"
						height="15"
						fill="none"
						stroke="currentColor"
						stroke-width="1.8"
					>
						<path d="M12.5 5.5 8 10l4.5 4.5" stroke-linecap="round" stroke-linejoin="round" />
						<line x1="4.5" y1="4" x2="4.5" y2="16" stroke-linecap="round" />
					</svg>
				</button>
			</div>
		</div>

		<nav class="sidebar-nav" aria-label="Navegación principal">
			{#each navItems as item (item.href)}
				<a
					href={resolve(item.href)}
					class="sidebar-link"
					aria-current={isActive(item.href, item.exact) ? 'page' : undefined}
					title={item.label}
				>
					<span class="sidebar-icon" aria-hidden="true">
						{#if item.icon === 'home'}
							<svg
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M3 10.5 12 3l9 7.5" />
								<path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
							</svg>
						{:else if item.icon === 'calendar'}
							<svg
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<rect x="3" y="4" width="18" height="18" rx="2" />
								<line x1="16" y1="2" x2="16" y2="6" />
								<line x1="8" y1="2" x2="8" y2="6" />
								<line x1="3" y1="10" x2="21" y2="10" />
							</svg>
						{:else if item.icon === 'users'}
							<svg
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
								<circle cx="9" cy="7" r="4" />
								<path d="M22 21v-2a4 4 0 0 0-3-3.87" />
								<path d="M16 3.13a4 4 0 0 1 0 7.75" />
							</svg>
						{:else if item.icon === 'building'}
							<svg
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<rect x="4" y="3" width="16" height="18" rx="2" />
								<path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M9 21v-3h6v3" />
							</svg>
						{:else}
							<svg
								viewBox="0 0 24 24"
								width="18"
								height="18"
								fill="none"
								stroke="currentColor"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path
									d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"
								/>
							</svg>
						{/if}
					</span>
					{#if sidebarMode === 'expanded'}
						<span class="sidebar-label">{item.label}</span>
					{/if}
				</a>
			{/each}
		</nav>
	</aside>

	<div class="app-body">
		<header class="topbar">
			<div class="topbar-inner">
				<div class="topbar-left">
					<div class="sidebar-mode-controls" role="group" aria-label="Control del menú lateral">
						<button
							type="button"
							class="mode-btn"
							class:is-active={sidebarMode === 'expanded'}
							onclick={() => setSidebarMode('expanded')}
							title="Expandir menú lateral"
							aria-label="Expandir menú lateral"
							aria-pressed={sidebarMode === 'expanded'}
						>
							<svg
								viewBox="0 0 20 20"
								width="15"
								height="15"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
							>
								<rect x="2.5" y="3.5" width="15" height="13" rx="2" />
								<line x1="8" y1="3.5" x2="8" y2="16.5" />
							</svg>
						</button>
						<button
							type="button"
							class="mode-btn"
							class:is-active={sidebarMode === 'minimized'}
							onclick={() => setSidebarMode('minimized')}
							title="Minimizar menú lateral"
							aria-label="Minimizar menú lateral"
							aria-pressed={sidebarMode === 'minimized'}
						>
							<svg
								viewBox="0 0 20 20"
								width="15"
								height="15"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
							>
								<rect x="2.5" y="3.5" width="15" height="13" rx="2" />
								<line x1="5.8" y1="3.5" x2="5.8" y2="16.5" />
							</svg>
						</button>
						<button
							type="button"
							class="mode-btn"
							class:is-active={sidebarMode === 'hidden'}
							onclick={() => setSidebarMode('hidden')}
							title="Ocultar menú lateral"
							aria-label="Ocultar menú lateral"
							aria-pressed={sidebarMode === 'hidden'}
						>
							<svg
								viewBox="0 0 20 20"
								width="15"
								height="15"
								fill="none"
								stroke="currentColor"
								stroke-width="1.8"
							>
								<path d="M12.5 5.5 8 10l4.5 4.5" stroke-linecap="round" stroke-linejoin="round" />
								<line x1="4.5" y1="4" x2="4.5" y2="16" stroke-linecap="round" />
							</svg>
						</button>
					</div>
					{#if sidebarMode === 'hidden'}
						<a href={resolve('/')} class="brand">Backoffice</a>
					{/if}
				</div>

				{#if data.userEmail}
					<div class="user-bar">
						<span class="user-email" title={data.userEmail}>{data.userEmail}</span>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a href="/cdn-cgi/access/logout" rel="external" class="logout-link">Salir</a>
					</div>
				{/if}
			</div>
		</header>

		<main class="main-content">
			{@render children()}
		</main>

		<footer class="footer">Backoffice interno</footer>
	</div>
</div>
