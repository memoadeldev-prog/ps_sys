import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDevice extends Document {
  number: number;
  type: "PS4" | "PS5";
  status: "AVAILABLE" | "BUSY" | "MAINTENANCE";
  pricePerHour: number;
  halfHourPrice: number;
  matchPrice: number;
  createdAt: Date;
  updatedAt: Date;
}

const DeviceSchema = new Schema<IDevice>(
  {
    number: { type: Number, required: true, unique: true },
    type: { type: String, enum: ["PS4", "PS5"], required: true },
    status: {
      type: String,
      enum: ["AVAILABLE", "BUSY", "MAINTENANCE"],
      default: "AVAILABLE",
    },
    pricePerHour: { type: Number, required: true },
    halfHourPrice: { type: Number, required: true },
    matchPrice: { type: Number, required: true, default: 20 },
  },
  { timestamps: true }
);

const Device: Model<IDevice> =
  mongoose.models.Device || mongoose.model<IDevice>("Device", DeviceSchema);

export default Device;
