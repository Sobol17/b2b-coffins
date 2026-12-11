import { resolve } from '$app/paths';
import BanknoteIcon from '@lucide/svelte/icons/banknote-arrow-up';
import BellIcon from '@lucide/svelte/icons/bell';
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import BuildingIcon from '@lucide/svelte/icons/building-2';
import ChartIcon from '@lucide/svelte/icons/chart-column';
import ClipboardListIcon from '@lucide/svelte/icons/clipboard-list';
import HammerIcon from '@lucide/svelte/icons/hammer';
import HistoryIcon from '@lucide/svelte/icons/history';
import KanbanIcon from '@lucide/svelte/icons/square-kanban';
import ListIcon from '@lucide/svelte/icons/list';
import MessageSquareIcon from '@lucide/svelte/icons/message-square';
import PackageIcon from '@lucide/svelte/icons/package';
import SettingsIcon from '@lucide/svelte/icons/settings';
import TagsIcon from '@lucide/svelte/icons/tags';
import TruckIcon from '@lucide/svelte/icons/truck';
import UsersIcon from '@lucide/svelte/icons/users';
import WalletIcon from '@lucide/svelte/icons/wallet';
import type { ShellLink } from '$lib/ui/shell/types';

/** Navigation flags of the CRM layout load. They only hide links: every page checks its own right. */
export interface CrmNavRights {
	readonly requests: boolean;
	readonly shop: boolean;
	readonly delivery: boolean;
	readonly stock: boolean;
	readonly payroll: boolean;
	readonly reports: boolean;
	readonly catalog: boolean;
	readonly counterparties: boolean;
	readonly support: boolean;
	readonly finance: boolean;
	readonly settings: boolean;
	readonly audit: boolean;
}

const WORK = 'Работа';
const BOOKS = 'Учёт';
const SALES = 'Продажи';
const ADMIN = 'Администрирование';

/** One list feeds the sidebar and mobile navigation. */
export function crmNav(can: CrmNavRights): ShellLink[] {
	const all: { readonly show: boolean; readonly link: ShellLink }[] = [
		{
			show: can.reports,
			link: {
				group: WORK,
				href: resolve('/crm/reports'),
				label: 'Аналитика',
				icon: ChartIcon
			}
		},
		{
			show: can.requests,
			link: {
				group: WORK,
				href: resolve('/crm/board'),
				label: 'Доска',
				icon: KanbanIcon
			}
		},
		{
			show: can.requests,
			link: {
				group: WORK,
				href: resolve('/crm/requests'),
				label: 'Заявки',
				icon: ClipboardListIcon
			}
		},
		{
			show: can.shop,
			link: {
				group: WORK,
				href: resolve('/crm/shop'),
				label: 'Цех',
				icon: HammerIcon
			}
		},
		{
			show: can.delivery,
			link: {
				group: WORK,
				href: resolve('/crm/delivery'),
				label: 'Доставка',
				icon: TruckIcon
			}
		},
		{
			show: can.support,
			link: {
				group: WORK,
				href: resolve('/crm/support'),
				label: 'Обращения',
				icon: MessageSquareIcon
			}
		},
		{
			show: can.stock,
			link: {
				group: BOOKS,
				href: resolve('/crm/stock'),
				label: 'Склад',
				icon: PackageIcon
			}
		},
		{
			show: can.payroll,
			link: {
				group: BOOKS,
				href: resolve('/crm/payroll'),
				label: 'Выплаты',
				icon: WalletIcon
			}
		},
		{
			show: can.finance,
			link: {
				group: BOOKS,
				href: resolve('/crm/finance'),
				label: 'Финансы',
				icon: BanknoteIcon
			}
		},
		{
			show: can.catalog,
			link: {
				group: SALES,
				href: resolve('/crm/catalog'),
				label: 'Каталог',
				icon: BookOpenIcon
			}
		},
		{
			show: can.catalog,
			link: {
				group: SALES,
				href: resolve('/crm/prices'),
				label: 'Прайсы и скидки',
				icon: TagsIcon
			}
		},
		{
			show: can.counterparties,
			link: {
				group: SALES,
				href: resolve('/crm/counterparties'),
				label: 'Контрагенты',
				icon: BuildingIcon
			}
		},
		{
			show: can.settings,
			link: {
				group: ADMIN,
				href: resolve('/crm/settings/users'),
				label: 'Пользователи',
				icon: UsersIcon
			}
		},
		{
			show: can.settings,
			link: {
				group: ADMIN,
				href: resolve('/crm/settings/dicts'),
				label: 'Справочники',
				icon: ListIcon
			}
		},
		{
			show: can.settings,
			link: {
				group: ADMIN,
				href: resolve('/crm/settings/notifications'),
				label: 'Уведомления',
				icon: BellIcon
			}
		},
		{
			show: can.settings,
			link: {
				group: ADMIN,
				href: resolve('/crm/settings'),
				label: 'Настройки',
				icon: SettingsIcon
			}
		},
		{
			show: can.audit,
			link: {
				group: ADMIN,
				href: resolve('/crm/settings/audit'),
				label: 'Журнал',
				icon: HistoryIcon
			}
		}
	];
	return all.filter((entry) => entry.show).map((entry) => entry.link);
}
