import { Schema, model, Document, Types } from 'mongoose';
import { decryptSensitiveField, encryptSensitiveField } from '../../utils/fieldEncryption';

export interface ClientDocument extends Document {
  userId?: Types.ObjectId;
  name?: string;
  document?: string;
  phone?: string;
  address?: string;
  notes?: string;
  documentHash?: string;
}

const clientSchema = new Schema<ClientDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
    name: { type: String, trim: true },
    document: {
      type: String,
      trim: true,
      set: encryptSensitiveField,
      get: decryptSensitiveField,
    },
    documentHash: { type: String, select: false },
    phone: { type: String, trim: true, set: encryptSensitiveField, get: decryptSensitiveField },
    address: { type: String, trim: true, set: encryptSensitiveField, get: decryptSensitiveField },
    notes: { type: String, trim: true, set: encryptSensitiveField, get: decryptSensitiveField },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { getters: true },
    toObject: { getters: true },
  },
);

clientSchema.index({ documentHash: 1 }, { unique: true, sparse: true });

export const ClientModel = model<ClientDocument>('Client', clientSchema);

export type IClient = ClientDocument;
export const Client = ClientModel;