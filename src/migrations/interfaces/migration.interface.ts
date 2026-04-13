import { Db } from 'mongodb';

export interface MigrationDefinition {
  name: string;
  up: (db: Db) => Promise<void>;
}
