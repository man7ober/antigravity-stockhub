import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface ISupplier extends Document {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  notes?: string;
  archivedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const supplierSchema = new Schema<ISupplier>({
  name: { type: String, required: true },
  contactPerson: { type: String, required: true },
  email: { type: String, required: true },
  phone: { type: String, required: true },
  address: { type: String, required: true },
  notes: { type: String },
  archivedAt: { type: Date }
}, {
  timestamps: true
});

export const Supplier: Model<ISupplier> = (mongoose.models && mongoose.models.Supplier)
  ? (mongoose.models.Supplier as Model<ISupplier>)
  : model<ISupplier>('Supplier', supplierSchema);

