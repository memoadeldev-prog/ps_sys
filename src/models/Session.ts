import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ISession extends Document {
  device?: mongoose.Types.ObjectId;
  deviceNumber?: number;
  deviceType?: "PS4" | "PS5";
  customer?: mongoose.Types.ObjectId;
  customerName?: string;
  type: "HOURLY" | "HALF_HOUR" | "OPEN" | "CAFE" | "MATCH";
  gameType?: string;
  startTime: Date;
  endTime?: Date;
  durationMinutes?: number;
  matchCount?: number;
  matchPrice?: number;
  pricePerHour: number;
  sessionPrice: number;
  discount: number;
  discountType: "PERCENTAGE" | "FIXED";
  orderItems: IOrderItem[];
  orderTotal: number;
  totalAmount: number;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
  createdBy: mongoose.Types.ObjectId;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>({
  product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  total: { type: Number, required: true },
});

const SessionSchema = new Schema<ISession>(
  {
    device: { type: Schema.Types.ObjectId, ref: "Device" },
    deviceNumber: { type: Number },
    deviceType: { type: String, enum: ["PS4", "PS5"] },
    customer: { type: Schema.Types.ObjectId, ref: "Customer" },
    customerName: { type: String },
    type: {
      type: String,
      enum: ["HOURLY", "HALF_HOUR", "OPEN", "CAFE", "MATCH"],
      required: true,
    },
    gameType: { type: String },
    startTime: { type: Date, required: true, default: Date.now },
    endTime: { type: Date },
    durationMinutes: { type: Number },
    matchCount: { type: Number },
    matchPrice: { type: Number, default: 0 },
    pricePerHour: { type: Number, default: 0 },
    sessionPrice: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    discountType: {
      type: String,
      enum: ["PERCENTAGE", "FIXED"],
      default: "FIXED",
    },
    orderItems: [OrderItemSchema],
    orderTotal: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "CANCELLED"],
      default: "ACTIVE",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    notes: { type: String },
  },
  { timestamps: true }
);

// Index for faster queries
SessionSchema.index({ status: 1, createdAt: -1 });
SessionSchema.index({ device: 1, status: 1 });

const Session: Model<ISession> =
  mongoose.models.Session || mongoose.model<ISession>("Session", SessionSchema);

export default Session;
