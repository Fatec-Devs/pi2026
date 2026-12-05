import { Document, model, Schema, Types } from 'mongoose';

export interface AuditLogDocument extends Document {
  actorUserId?: Types.ObjectId;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ipAddress?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<AuditLogDocument>(
  {
    actorUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    actorRole: { type: String },
    action: { type: String, required: true, maxlength: 120 },
    resourceType: { type: String, required: true, maxlength: 80 },
    resourceId: { type: String, maxlength: 120 },
    ipAddress: { type: String, maxlength: 64 },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);
auditLogSchema.index({ createdAt: -1 });

auditLogSchema.pre('save', function () {
  if (!this.isNew) throw new Error('Audit logs are append-only');
});

for (const operation of [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete',
] as const) {
  auditLogSchema.pre(operation, function () {
    throw new Error('Audit logs are append-only');
  });
}

export const AuditLogModel = model<AuditLogDocument>('AuditLog', auditLogSchema);
