import { Schema, model, Document } from 'mongoose';
import { UserRole } from '../../types';
import { decryptSensitiveField, encryptSensitiveField } from '../../utils/fieldEncryption';

export interface UserDocument extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      required: true,
      enum: ['ADMIN', 'CLIENT'],
      default: 'CLIENT',
    },
    phone: { type: String, trim: true, set: encryptSensitiveField, get: decryptSensitiveField },
    active: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: { getters: true },
    toObject: { getters: true },
  },
);

userSchema.index({ email: 1 }, { unique: true });

export const UserModel = model<UserDocument>('User', userSchema);

export type IUser = UserDocument;
export const User = UserModel;