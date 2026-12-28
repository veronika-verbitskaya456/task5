#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/052298e9d24d19f325297c6af483fa0423af28190e50d5399e7dde420b480e5a/contract';
import startContract from '../../snapshots/052298e9d24d19f325297c6af483fa0423af28190e50d5399e7dde420b480e5a/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/72bfd73521158b41cf6ac55f8294e57c38af702cbadcb811ed48122ff45388dd/contract';
import endContract from '../../snapshots/72bfd73521158b41cf6ac55f8294e57c38af702cbadcb811ed48122ff45388dd/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.renameConstraint({
        schema: 'public',
        table: 'User',
        kind: 'unique',
        from: 'User_email_key',
        to: 'idx_user_email',
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
