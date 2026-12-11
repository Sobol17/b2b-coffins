import { database } from '../src/lib/server/db/client';
import { catalogImport } from './admin/catalog';
import { counterpartyCreate } from './admin/counterparty';
import { notificationsSync } from './admin/notifications';
import { payrollBackfillCrews } from './admin/payroll';
import { priceImport } from './admin/price';
import { requestTransition } from './admin/request';
import { rolesSync } from './admin/roles';
import { shopSyncCommand } from './admin/shop';
import { stockCostBackfillCommand } from './admin/stock';
import {
	provisionServiceAdmin,
	resetServiceAdminPassword,
	retireLegacyAdmin
} from './admin/service-admin';
import { userCreate } from './admin/user';

const USAGE = `pnpm admin <command> [options]

  user:create          --phone --name --role --password [--counterparty] [--email]
  user:service-create  --phone [--email] [--name] [--show-in-users] (пароль из SERVICE_ADMIN_PASSWORD)
  user:service-reset   --id (пароль из SERVICE_ADMIN_PASSWORD)
  user:service-retire  --id <old-id> --replacement <service-id>
  counterparty:create  --name --price-list --admin-phone --admin-name --admin-password [--admin-email]
                       [--discount] [--scheme] [--inn] [--address] [--phone] [--email]
  price:import         --file <xlsx|csv> --price-list
  catalog:import       --file <json> [--hide-others]
  request:transition   --request <number> --to <status> --actor <email> [--reason] [--comment]
  payroll:backfill-crews
  notifications:sync
  roles:sync
  stock:cost-backfill
  shop:sync
`;

async function main(): Promise<void> {
	const [command, ...argv] = process.argv.slice(2);
	// The same handle the services hold: the console must not race its own process over WAL.
	const db = database;

	switch (command) {
		case 'user:create':
			return userCreate(db, argv);
		case 'user:service-create':
			return provisionServiceAdmin(db, argv);
		case 'user:service-reset':
			return resetServiceAdminPassword(db, argv);
		case 'user:service-retire':
			return retireLegacyAdmin(db, argv);
		case 'counterparty:create':
			return counterpartyCreate(db, argv);
		case 'price:import':
			return priceImport(db, argv);
		case 'catalog:import':
			return catalogImport(db, argv);
		case 'request:transition':
			return requestTransition(db, argv);
		case 'payroll:backfill-crews':
			return payrollBackfillCrews(db);
		case 'notifications:sync':
			return notificationsSync(db);
		case 'roles:sync':
			return rolesSync(db);
		case 'stock:cost-backfill':
			return stockCostBackfillCommand(db);
		case 'shop:sync':
			return shopSyncCommand(db);
		default:
			console.error(USAGE);
			process.exit(1);
	}
}

main().catch((err: unknown) => {
	console.error(err instanceof Error ? err.message : err);
	process.exit(1);
});
