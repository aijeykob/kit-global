import { Db } from 'mongodb';
import { MigrationDefinition } from '../interfaces/migration.interface';

/**
 * Initial migration creates all core collections and indexes
 * required by current auth logic and planned task/project domain.
 */
export const initMigration: MigrationDefinition = {
  name: '20260410000000-init',
  async up(db: Db): Promise<void> {
    const existingCollections = await db
      .listCollections({}, { nameOnly: true })
      .toArray();

    const names = new Set(
      existingCollections.map((collection) => collection.name),
    );

    const ensureCollection = async (collectionName: string): Promise<void> => {
      if (!names.has(collectionName)) {
        await db.createCollection(collectionName);
      }
    };

    await ensureCollection('users');
    await ensureCollection('user_sessions');

    // Planned domain collections to keep DB structure ready for next features.
    await ensureCollection('projects');
    await ensureCollection('tasks');
    await ensureCollection('task_comments');
    await ensureCollection('task_tags');

    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db
      .collection('users')
      .createIndex({ isDeleted: 1, emailVerified: 1, role: 1 });

    await db
      .collection('user_sessions')
      .createIndex({ userId: 1 }, { unique: true });

    await db.collection('projects').createIndex({ ownerId: 1, isDeleted: 1 });

    await db
      .collection('tasks')
      .createIndex({ ownerId: 1, projectId: 1, isDeleted: 1 });
    await db
      .collection('tasks')
      .createIndex({ title: 'text', description: 'text' });
    await db.collection('tasks').createIndex({ location: '2dsphere' });

    await db
      .collection('task_comments')
      .createIndex({ taskId: 1, createdAt: -1 });
    await db
      .collection('task_tags')
      .createIndex({ ownerId: 1, name: 1 }, { unique: true });
  },
};
