import mongoose, { Schema, model, Document, Model } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: 'admin' | 'manager' | 'viewer';
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'manager', 'viewer'], default: 'manager' }
}, {
  timestamps: true
});

export const User: Model<IUser> = (mongoose.models && mongoose.models.User)
  ? (mongoose.models.User as Model<IUser>)
  : model<IUser>('User', userSchema);

