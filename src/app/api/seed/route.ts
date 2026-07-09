import { NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import User from "@/models/User";
import Device from "@/models/Device";
import Product from "@/models/Product";
import Customer from "@/models/Customer";
import Session from "@/models/Session";
import bcrypt from "bcryptjs";

export async function GET() {
  try {
    await dbConnect();

    // 1. Clear everything
    await User.deleteMany({});
    await Device.deleteMany({});
    await Product.deleteMany({});
    await Customer.deleteMany({});
    await Session.deleteMany({});

    // 2. Create Admin
    const hashedPassword = await bcrypt.hash("admin123", 12);
    const admin = await User.create({
      name: "مدير النظام",
      email: "admin@pscafe.com",
      password: hashedPassword,
      role: "ADMIN",
    });

    // 3. Create Devices
    const devices = [];
    for (let i = 1; i <= 15; i++) {
      devices.push({
        number: i,
        type: i <= 5 ? "PS5" : "PS4",
        status: "AVAILABLE",
        pricePerHour: i <= 5 ? 80 : 50,
        halfHourPrice: i <= 5 ? 45 : 30,
      });
    }
    const createdDevices = await Device.insertMany(devices);

    // 4. Create Products
    const products = [
      { name: "بيبسي", category: "DRINK", price: 15, stock: 100, lowStockAlert: 10 },
      { name: "كوكاكولا", category: "DRINK", price: 15, stock: 120, lowStockAlert: 10 },
      { name: "عصير بيتي", category: "DRINK", price: 20, stock: 80, lowStockAlert: 5 },
      { name: "شيبسي بالجبنة", category: "CHIPS", price: 10, stock: 150, lowStockAlert: 15 },
      { name: "دوريتوس", category: "CHIPS", price: 15, stock: 90, lowStockAlert: 15 },
      { name: "مولتو", category: "SNACK", price: 10, stock: 200, lowStockAlert: 20 },
      { name: "شوكولاتة جلاكسي", category: "SNACK", price: 30, stock: 50, lowStockAlert: 5 },
      { name: "ذراع إضافي", category: "EXTRA", price: 10, stock: 999, lowStockAlert: 0 },
      { name: "قهوة تركي", category: "DRINK", price: 25, stock: 100, lowStockAlert: 10 },
      { name: "نسكافيه", category: "DRINK", price: 30, stock: 100, lowStockAlert: 10 },
    ];
    const createdProducts = await Product.insertMany(products);

    // 5. Create Customers
    const customers = [];
    for (let i = 1; i <= 50; i++) {
      customers.push({
        name: `عميل رقم ${i}`,
        phone: `01${Math.floor(100000000 + Math.random() * 900000000)}`,
        points: Math.floor(Math.random() * 500),
        totalVisits: Math.floor(Math.random() * 50),
        totalSpent: Math.floor(Math.random() * 5000),
        createdAt: new Date(Date.now() - Math.random() * 10000000000), // Random date in past year
      });
    }
    const createdCustomers = await Customer.insertMany(customers);

    // 6. Create 500+ Sessions
    const sessions = [];
    const games = ["FIFA 24", "PES 21", "GTA V", "Crash", "Mortal Kombat", "Tekken 8"];
    const types = ["HOURLY", "OPEN"];
    
    // Generate dates over the last 180 days (6 months)
    const now = Date.now();
    const oneDay = 24 * 60 * 60 * 1000;

    for (let i = 0; i < 500; i++) {
      // Random date in the last 180 days
      const daysAgo = Math.floor(Math.random() * 180);
      const randomStartHour = 10 + Math.floor(Math.random() * 14); // Between 10 AM and midnight
      const startTime = new Date(now - (daysAgo * oneDay));
      startTime.setHours(randomStartHour, Math.floor(Math.random() * 60), 0, 0);
      
      // Duration between 1 and 4 hours
      const durationHours = 1 + Math.random() * 3;
      const endTime = new Date(startTime.getTime() + durationHours * 60 * 60 * 1000);
      
      const device = createdDevices[Math.floor(Math.random() * createdDevices.length)];
      const sessionType = types[Math.floor(Math.random() * types.length)];
      
      // Random products
      const orderItems = [];
      let orderTotal = 0;
      const numProducts = Math.floor(Math.random() * 4); // 0 to 3 products
      for (let j = 0; j < numProducts; j++) {
        const prod = createdProducts[Math.floor(Math.random() * createdProducts.length)];
        const qty = 1 + Math.floor(Math.random() * 2);
        orderTotal += prod.price * qty;
        orderItems.push({
          product: prod._id,
          productName: prod.name,
          quantity: qty,
          unitPrice: prod.price,
          total: prod.price * qty,
        });
      }

      const sessionPrice = Math.floor(durationHours * device.pricePerHour);
      const totalAmount = sessionPrice + orderTotal;

      sessions.push({
        device: device._id,
        deviceNumber: device.number,
        deviceType: device.type,
        customer: Math.random() > 0.5 ? createdCustomers[Math.floor(Math.random() * createdCustomers.length)]._id : undefined,
        customerName: "زائر",
        type: sessionType,
        gameType: games[Math.floor(Math.random() * games.length)],
        startTime: startTime,
        endTime: endTime,
        durationMinutes: Math.floor(durationHours * 60),
        pricePerHour: device.pricePerHour,
        sessionPrice: sessionPrice,
        orderItems: orderItems,
        orderTotal: orderTotal,
        discount: 0,
        discountType: "FIXED",
        totalAmount: totalAmount,
        status: "COMPLETED",
        createdBy: admin._id,
        createdAt: startTime, // Set creation time to match start time for reports
      });
    }

    await Session.insertMany(sessions);

    return NextResponse.json({ 
      message: "تم إنشاء البيانات الافتراضية بنجاح!", 
      stats: {
        devices: createdDevices.length,
        products: createdProducts.length,
        customers: createdCustomers.length,
        sessions: sessions.length
      }
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "حدث خطأ غير متوقع";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
