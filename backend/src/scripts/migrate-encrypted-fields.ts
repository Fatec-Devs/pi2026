import mongoose from 'mongoose';
import { env, validateEnvironment } from '../config/env';
import {
  decryptSensitiveField,
  encryptSensitiveField,
  hashDocument,
} from '../utils/fieldEncryption';

function encryptLegacyValue(value: unknown): unknown {
  if (typeof value !== 'string' || value.startsWith('enc:v1:')) return value;
  return encryptSensitiveField(value);
}

async function migrateCollection(
  collectionName: string,
  fields: string[],
  addDocumentHash = false,
) {
  const collection = mongoose.connection.db!.collection(collectionName);
  const cursor = collection.find({});

  for await (const document of cursor) {
    const updates: Record<string, unknown> = {};
    for (const field of fields) {
      const currentValue = document[field];
      if (typeof currentValue === 'string') {
        updates[field] = encryptLegacyValue(currentValue);
      }
    }

    if (addDocumentHash && typeof document.document === 'string') {
      updates.documentHash = hashDocument(decryptSensitiveField(document.document));
    }

    if (Object.keys(updates).length) {
      await collection.updateOne({ _id: document._id }, { $set: updates });
    }
  }
}

async function main() {
  validateEnvironment();
  await mongoose.connect(env.mongoUri);
  try {
    await migrateCollection('clients', ['document', 'phone', 'address', 'notes'], true);
    await migrateCollection('users', ['phone']);
    await migrateCollection('serviceorders', ['notes']);
    await migrateCollection('privacyrequests', ['details', 'resolutionNote']);
    const orders = mongoose.connection.db!.collection('serviceorders');
    for await (const order of orders.find({})) {
      const services = Array.isArray(order.services) ? order.services : [];
      const encryptedServices = services.map((service: Record<string, unknown>) => ({
        ...service,
        description:
          encryptLegacyValue(service.description),
        timeNotes:
          encryptLegacyValue(service.timeNotes),
      }));
      if (services.length) {
        await orders.updateOne({ _id: order._id }, { $set: { services: encryptedServices } });
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('PII encryption migration failed:', error);
  process.exitCode = 1;
});
