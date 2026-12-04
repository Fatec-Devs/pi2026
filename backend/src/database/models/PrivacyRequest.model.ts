import { Document, model, Schema, Types } from 'mongoose';
import { decryptSensitiveField, encryptSensitiveField } from '../../utils/fieldEncryption';

export type PrivacyRequestType = 'ACCESS' | 'CORRECTION' | 'DELETION';
export type PrivacyRequestStatus = 'PENDING' | 'COMPLETED' | 'REJECTED';

export interface PrivacyRequestDocument extends Document {
  userId: Types.ObjectId;
  type: PrivacyRequestType;
  details?: string;
  status: PrivacyRequestStatus;
  resolutionNote?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
}

const privacyRequestSchema = new Schema<PrivacyRequestDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['ACCESS', 'CORRECTION', 'DELETION'], required: true },
    details: {
      type: String,
      trim: true,
      set: encryptSensitiveField,
      get: decryptSensitiveField,
      validate: {
        validator: (value?: string) => !value || (decryptSensitiveField(value)?.length ?? 0) <= 1000,
        message: 'Details must not exceed 1000 characters',
      },
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'REJECTED'],
      default: 'PENDING',
      required: true,
    },
    resolutionNote: {
      type: String,
      trim: true,
      set: encryptSensitiveField,
      get: decryptSensitiveField,
      validate: {
        validator: (value?: string) => !value || (decryptSensitiveField(value)?.length ?? 0) <= 1000,
        message: 'Resolution note must not exceed 1000 characters',
      },
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
    toJSON: { getters: true },
    toObject: { getters: true },
  },
);

export const PrivacyRequestModel = model<PrivacyRequestDocument>(
  'PrivacyRequest',
  privacyRequestSchema,
);
