// Tailwind v4 registry Dialog and Alert Dialog (shadcn-svelte@7ff65b4).
export const standardDialogContent =
	'fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 grid-cols-1 gap-4 overflow-y-auto rounded-lg border border-border bg-popover p-6 text-popover-foreground shadow-lg duration-200 outline-none data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 sm:max-w-lg';

export const standardDialogOverlay =
	'bg-black/50 duration-200 supports-backdrop-filter:backdrop-blur-none';
export const standardDialogFooter = 'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end';
