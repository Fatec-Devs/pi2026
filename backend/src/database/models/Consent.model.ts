import { Document, model, Schema, Types } from 'mongoose';

export interface ConsentDocument extends Document {
  userId: Types.ObjectId;
  purpose: string;
  policyVersion: string;
  grantedAt: Date;
  revokedAt?: Date;
}

const consentSchema = new Schema<ConsentDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    purpose: { type: String, required: true, trim: true, maxlength: 120 },
    policyVersion: { type: String, required: true },
    grantedAt: { type: Date, required: true, default: Date.now },
    revokedAt: { type: Date },
  },
  { versionKey: false },
);

export const ConsentModel = model<ConsentDocument>('Consent', consentSchema);
