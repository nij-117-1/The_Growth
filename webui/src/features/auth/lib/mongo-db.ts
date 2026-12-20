// src/features/auth/lib/mongo-db.ts
/**
 * MongoDB implementation of the user store.
 * Mirrors the interface of json-db.ts so the dispatcher can swap backends.
 * Uses a cached singleton client to survive Next.js dev hot reloads.
 */

import { MongoClient, type Collection, type Db } from 'mongodb';
import { UserRecord } from '@/features/identity/types';

interface MongoUserDoc extends Omit<UserRecord, never> {
  _id?: unknown;
}

const DEFAULT_DB_NAME = 'ai_studio';
const USERS_COLLECTION = 'users';

function getConfig(): { uri: string; dbName: string } {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is required when USER_DB_TYPE=mongo (e.g. mongodb://admin:password@mongodb-service.mongodb.svc.cluster.local:27017/?authSource=admin)'
    );
  }
  return { uri, dbName: process.env.MONGODB_DB_NAME || DEFAULT_DB_NAME };
}

// Cache the client promise on globalThis so hot reloads reuse the connection.
const globalForMongo = globalThis as unknown as {
  mongoClientPromise?: Promise<Db>;
};

function getDb(): Promise<Db> {
  if (!globalForMongo.mongoClientPromise) {
    const { uri, dbName } = getConfig();
    globalForMongo.mongoClientPromise = MongoClient.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    }).then(async (client) => {
      const db = client.db(dbName);
      await ensureIndexes(db);
      return db;
    });
  }
  return globalForMongo.mongoClientPromise;
}

async function getCollection(): Promise<Collection<MongoUserDoc>> {
  const db = await getDb();
  return db.collection<MongoUserDoc>(USERS_COLLECTION);
}

async function ensureIndexes(db: Db): Promise<void> {
  await db.collection(USERS_COLLECTION).createIndex({ username: 1 }, { unique: true });
}

/**
 * Maps a Mongo document to a UserRecord, stripping the internal _id field.
 */
function toUserRecord(doc: MongoUserDoc): UserRecord {
  const record = { ...doc } as Partial<MongoUserDoc>;
  delete record._id;
  return record as UserRecord;
}

export async function getUsers(): Promise<UserRecord[]> {
  const collection = await getCollection();
  const docs = await collection.find({}).sort({ createdAt: 1 }).toArray();
  return docs.map(toUserRecord);
}

export async function findUserByUsername(username: string): Promise<UserRecord | undefined> {
  const collection = await getCollection();
  const doc = await collection.findOne({ username });
  return doc ? toUserRecord(doc) : undefined;
}

export async function addUser(user: UserRecord): Promise<void> {
  const collection = await getCollection();
  try {
    await collection.insertOne({ ...user });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code: number }).code === 11000
    ) {
      throw new Error(`User '${user.username}' already exists`);
    }
    throw error;
  }
}

export async function updateUser(
  username: string,
  updates: Partial<Pick<UserRecord, 'email' | 'passwordHash' | 'roles' | 'active' | 'failedLoginAttempts'>>
): Promise<UserRecord> {
  const collection = await getCollection();
  const result = await collection.findOneAndUpdate(
    { username },
    { $set: updates },
    { returnDocument: 'after' }
  );
  if (!result) {
    throw new Error(`User '${username}' not found`);
  }
  return toUserRecord(result);
}
