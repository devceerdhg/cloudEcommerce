import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { User } from '../models/user.model.js';
import { Category } from '../models/category.model.js';
import { Product } from '../models/product.model.js';
import { Coupon } from '../models/coupon.model.js';
import { Order } from '../models/order.model.js';

export const seedDatabase = async ({ clearExisting = true } = {}) => {
  if (!clearExisting) {
    const existingCount = await Product.countDocuments();
    if (existingCount > 0) return;
  }

  console.log('Seeding categories, products, and coupons...');
  if (clearExisting) {
    await Promise.all([
      Category.deleteMany({}),
      Product.deleteMany({}),
      Coupon.deleteMany({}),
    ]);
  }

  const adminExists = await User.findOne({ email: 'admin@shopbd.com' });
  if (!adminExists) {
    await User.create({
      name: 'Store Admin',
      email: 'admin@shopbd.com',
      passwordHash: 'admin1234',
      phone: '01700000000',
      role: 'ADMIN',
    });
    console.log('Admin user created (admin@shopbd.com / admin1234)');
  }

  const electronics = await Category.create({
    name: 'Electronics',
    slug: 'electronics',
    description: 'Smartphones, audio gear, laptops and everyday tech.',
    image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=600&q=80',
  });

  const fashion = await Category.create({
    name: 'Fashion',
    slug: 'fashion',
    description: 'Men and women apparel, footwear, and lifestyle wear.',
    image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=600&q=80',
  });

  const accessories = await Category.create({
    name: 'Accessories',
    slug: 'accessories',
    description: 'Watches, backpacks, wallets, and smart wearables.',
    image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=80',
  });

  const homeLiving = await Category.create({
    name: 'Home & Living',
    slug: 'home-living',
    description: 'Modern desk setups, lighting, and kitchen essentials.',
    image: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=600&q=80',
  });

  const audioSub = await Category.create({
    name: 'Headphones & Audio',
    slug: 'headphones-audio',
    parentId: electronics._id,
    description: 'Wireless earbuds, ANC headphones, and Bluetooth speakers.',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80',
  });

  const mensWearSub = await Category.create({
    name: "Men's Clothing",
    slug: 'mens-clothing',
    parentId: fashion._id,
    description: 'Premium cotton tees, hoodies, and casual shirts.',
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80',
  });

  const products = [
    {
      title: 'Sony WH-1000XM5 Wireless ANC Headphones',
      description:
        'Industry-leading noise cancellation with dual processors, 30-hour battery life, crystal-clear hands-free calling, and ultra-comfortable lightweight design.',
      brand: 'Sony',
      category: audioSub._id,
      basePrice: 36500,
      discountPrice: 32990,
      sku: 'SNY-XM5-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?auto=format&fit=crop&w=900&q=80',
          isPrimary: false,
        },
      ],
      variants: [
        { color: 'Midnight Black', colorHex: '#1e293b', sku: 'SNY-XM5-BLK', stock: 12 },
        { color: 'Platinum Silver', colorHex: '#cbd5e1', sku: 'SNY-XM5-SLV', stock: 7 },
      ],
      specifications: [
        { key: 'Driver Unit', value: '30mm Carbon Fiber' },
        { key: 'Battery Life', value: 'Up to 30 Hours (ANC On)' },
        { key: 'Bluetooth', value: 'v5.2 Multipoint' },
        { key: 'Weight', value: '250g' },
      ],
      ratingsAvg: 4.8,
      ratingsCount: 42,
      soldCount: 118,
      isFeatured: true,
    },
    {
      title: 'Apple Watch Series 9 GPS 45mm',
      description:
        'Powered by the S9 SiP with a brighter Always-On Retina display, double tap gesture, advanced health tracking, and fast charging.',
      brand: 'Apple',
      category: accessories._id,
      basePrice: 52000,
      discountPrice: 48500,
      sku: 'APL-AW9-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?auto=format&fit=crop&w=900&q=80',
          isPrimary: false,
        },
      ],
      variants: [
        { size: '41mm', color: 'Midnight', colorHex: '#0f172a', sku: 'APL-AW9-41M', priceOverride: 45500, stock: 6 },
        { size: '45mm', color: 'Starlight', colorHex: '#f1f5f9', sku: 'APL-AW9-45S', priceOverride: 48500, stock: 9 },
      ],
      specifications: [
        { key: 'Display', value: 'Always-On Retina LTPO OLED' },
        { key: 'Water Resistance', value: '50 meters' },
        { key: 'Connectivity', value: 'GPS + Wi-Fi + Bluetooth 5.3' },
      ],
      ratingsAvg: 4.9,
      ratingsCount: 31,
      soldCount: 84,
      isFeatured: true,
    },
    {
      title: 'Minimalist Heavyweight Cotton Hoodie',
      description:
        'Crafted from 420GSM organic brushed fleece cotton with dropped shoulders, double-lined hood, and ribbed cuffs for all-day comfort.',
      brand: 'UrbanLoom',
      category: mensWearSub._id,
      basePrice: 2200,
      discountPrice: 1750,
      sku: 'ULM-HD-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1578768079052-aa76e52ff62e?auto=format&fit=crop&w=900&q=80',
          isPrimary: false,
        },
      ],
      variants: [
        { size: 'M', color: 'Charcoal', colorHex: '#334155', sku: 'ULM-HD-CHR-M', stock: 15 },
        { size: 'L', color: 'Charcoal', colorHex: '#334155', sku: 'ULM-HD-CHR-L', stock: 20 },
        { size: 'XL', color: 'Olive', colorHex: '#4d7c0f', sku: 'ULM-HD-OLV-XL', stock: 8 },
        { size: 'M', color: 'Sand', colorHex: '#d6d3d1', sku: 'ULM-HD-SND-M', stock: 0 },
      ],
      specifications: [
        { key: 'Fabric', value: '100% Organic Cotton (420 GSM)' },
        { key: 'Fit', value: 'Relaxed Boxy Fit' },
        { key: 'Care', value: 'Machine Wash Cold' },
      ],
      ratingsAvg: 4.6,
      ratingsCount: 64,
      soldCount: 240,
      isFeatured: true,
    },
    {
      title: 'Keychron K2 Pro Mechanical Keyboard',
      description:
        'QMK/VIA programmable wireless mechanical keyboard with hot-swappable tactile switches, PBT keycaps, and Mac/Windows support.',
      brand: 'Keychron',
      category: electronics._id,
      basePrice: 11800,
      discountPrice: 10500,
      sku: 'KEY-K2P-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
      ],
      variants: [
        { size: 'Red Switch', color: 'Space Gray', colorHex: '#475569', sku: 'KEY-K2P-RED', stock: 14 },
        { size: 'Brown Switch', color: 'Space Gray', colorHex: '#475569', sku: 'KEY-K2P-BRN', stock: 10 },
      ],
      specifications: [
        { key: 'Layout', value: '75% Compact (84 Keys)' },
        { key: 'Connection', value: 'Bluetooth 5.1 & USB-C Wired' },
        { key: 'Battery', value: '4000mAh' },
      ],
      ratingsAvg: 4.9,
      ratingsCount: 27,
      soldCount: 73,
      isFeatured: true,
    },
    {
      title: 'Classic Leather Chronograph Wristwatch',
      description:
        'Sapphire crystal glass, Japanese quartz movement, 5ATM water resistance, and genuine Italian calfskin strap.',
      brand: 'Seiko',
      category: accessories._id,
      basePrice: 18500,
      discountPrice: null,
      sku: 'SKO-CHR-001',
      totalStock: 11,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
      ],
      specifications: [
        { key: 'Case Diameter', value: '41mm Stainless Steel' },
        { key: 'Strap', value: 'Genuine Leather' },
        { key: 'Water Resistance', value: '50m / 5ATM' },
      ],
      ratingsAvg: 4.7,
      ratingsCount: 19,
      soldCount: 45,
      isFeatured: false,
    },
    {
      title: 'Nordic Minimalist LED Desk Lamp',
      description:
        'Eye-care flicker-free LED desk lamp with stepless dimming, 3 color temperature modes, and touch aluminum body.',
      brand: 'Lumina',
      category: homeLiving._id,
      basePrice: 3400,
      discountPrice: 2890,
      sku: 'LUM-DL-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
      ],
      variants: [
        { color: 'Matte Black', colorHex: '#18181b', sku: 'LUM-DL-BLK', stock: 18 },
        { color: 'Warm White', colorHex: '#fafaf9', sku: 'LUM-DL-WHT', stock: 12 },
      ],
      specifications: [
        { key: 'Color Temp', value: '3000K - 6000K' },
        { key: 'Power', value: '12W USB-C' },
      ],
      ratingsAvg: 4.5,
      ratingsCount: 22,
      soldCount: 91,
      isFeatured: false,
    },
    {
      title: 'AirRunner Lightweight Running Sneakers',
      description:
        'Breathable engineered mesh upper with responsive EVA foam cushioning for daily running and street style.',
      brand: 'Nike',
      category: fashion._id,
      basePrice: 8900,
      discountPrice: 7490,
      sku: 'NIK-AR-001',
      images: [
        {
          url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
        {
          url: 'https://images.unsplash.com/photo-1560343090-f0409e92791a?auto=format&fit=crop&w=900&q=80',
          isPrimary: false,
        },
      ],
      variants: [
        { size: '41', color: 'Crimson Red', colorHex: '#dc2626', sku: 'NIK-AR-41', stock: 5 },
        { size: '42', color: 'Crimson Red', colorHex: '#dc2626', sku: 'NIK-AR-42', stock: 9 },
        { size: '43', color: 'Core Black', colorHex: '#111827', sku: 'NIK-AR-43', stock: 6 },
      ],
      specifications: [
        { key: 'Upper', value: 'Breathable Knit Mesh' },
        { key: 'Sole', value: 'Dual-Density EVA' },
      ],
      ratingsAvg: 4.7,
      ratingsCount: 53,
      soldCount: 165,
      isFeatured: true,
    },
    {
      title: 'Everyday Tech Laptop Backpack 22L',
      description:
        'Water-resistant ballistic nylon backpack with padded 16-inch laptop compartment, hidden anti-theft pocket, and luggage strap.',
      brand: 'PeakCarry',
      category: accessories._id,
      basePrice: 4500,
      discountPrice: 3850,
      sku: 'PKC-BP-001',
      totalStock: 25,
      images: [
        {
          url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
          isPrimary: true,
        },
      ],
      specifications: [
        { key: 'Capacity', value: '22 Liters' },
        { key: 'Laptop Fit', value: 'Up to 16 inches' },
        { key: 'Material', value: '1680D Ballistic Nylon' },
      ],
      ratingsAvg: 4.6,
      ratingsCount: 38,
      soldCount: 132,
      isFeatured: false,
    },
  ];

  const createdProducts = await Product.create(products);

  let sampleCustomer = await User.findOne({ email: 'nadia@example.com' });
  if (!sampleCustomer) {
    sampleCustomer = await User.create({
      name: 'Nadia Rahman',
      email: 'nadia@example.com',
      passwordHash: 'customer123',
      phone: '01712345678',
      role: 'CUSTOMER',
    });
  }

  const existingOrders = await Order.countDocuments();
  if (existingOrders === 0 && createdProducts.length >= 4) {
    const daysAgo = (d) => new Date(Date.now() - d * 24 * 60 * 60 * 1000);
    await Order.insertMany([
      {
        orderNumber: 'MR-2026-10011',
        user: sampleCustomer._id,
        items: [
          {
            product: createdProducts[0]._id,
            titleSnapshot: createdProducts[0].title,
            skuSnapshot: createdProducts[0].sku,
            imageSnapshot: createdProducts[0].images[0]?.url || '',
            unitPrice: 32990,
            quantity: 1,
            lineTotal: 32990,
          },
        ],
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Road 6, Banani',
          city: 'Dhaka',
          postalCode: '1213',
          country: 'Bangladesh',
        },
        deliveryMethod: 'STANDARD',
        subtotal: 32990,
        shippingFee: 0,
        discountAmount: 1500,
        totalAmount: 31490,
        couponCode: 'ROSE10',
        paymentMethod: 'SSLCOMMERZ',
        paymentStatus: 'PAID',
        orderStatus: 'DELIVERED',
        statusHistory: [
          { status: 'CONFIRMED', note: 'Paid via SSLCommerz', updatedAt: daysAgo(5) },
          { status: 'DELIVERED', note: 'Parcel delivered', updatedAt: daysAgo(3) },
        ],
        createdAt: daysAgo(5),
        updatedAt: daysAgo(3),
      },
      {
        orderNumber: 'MR-2026-10012',
        user: sampleCustomer._id,
        items: [
          {
            product: createdProducts[2]._id,
            titleSnapshot: createdProducts[2].title,
            skuSnapshot: createdProducts[2].sku,
            imageSnapshot: createdProducts[2].images[0]?.url || '',
            unitPrice: 1750,
            quantity: 2,
            lineTotal: 3500,
          },
        ],
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Road 6, Banani',
          city: 'Dhaka',
          postalCode: '1213',
          country: 'Bangladesh',
        },
        deliveryMethod: 'EXPRESS',
        subtotal: 3500,
        shippingFee: 150,
        discountAmount: 500,
        totalAmount: 3150,
        couponCode: 'WELCOME500',
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
        orderStatus: 'SHIPPED',
        statusHistory: [
          { status: 'CONFIRMED', note: 'Order confirmed (COD)', updatedAt: daysAgo(3) },
          { status: 'SHIPPED', note: 'Dispatched via Steadfast', updatedAt: daysAgo(2) },
        ],
        createdAt: daysAgo(3),
        updatedAt: daysAgo(2),
      },
      {
        orderNumber: 'MR-2026-10013',
        user: sampleCustomer._id,
        items: [
          {
            product: createdProducts[3]._id,
            titleSnapshot: createdProducts[3].title,
            skuSnapshot: createdProducts[3].sku,
            imageSnapshot: createdProducts[3].images[0]?.url || '',
            unitPrice: 10500,
            quantity: 1,
            lineTotal: 10500,
          },
        ],
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Road 6, Banani',
          city: 'Dhaka',
          postalCode: '1213',
          country: 'Bangladesh',
        },
        deliveryMethod: 'STANDARD',
        subtotal: 10500,
        shippingFee: 0,
        discountAmount: 0,
        totalAmount: 10500,
        paymentMethod: 'SSLCOMMERZ',
        paymentStatus: 'PAID',
        orderStatus: 'PROCESSING',
        statusHistory: [
          { status: 'CONFIRMED', note: 'Payment verified', updatedAt: daysAgo(1) },
          { status: 'PROCESSING', note: 'Packing in progress', updatedAt: daysAgo(1) },
        ],
        createdAt: daysAgo(1),
        updatedAt: daysAgo(1),
      },
      {
        orderNumber: 'MR-2026-10014',
        user: sampleCustomer._id,
        items: [
          {
            product: createdProducts[1]._id,
            titleSnapshot: createdProducts[1].title,
            skuSnapshot: createdProducts[1].sku,
            imageSnapshot: createdProducts[1].images[0]?.url || '',
            unitPrice: 48500,
            quantity: 1,
            lineTotal: 48500,
          },
        ],
        shippingAddress: {
          fullName: 'Nadia Rahman',
          phone: '01712345678',
          street: 'House 14, Road 6, Banani',
          city: 'Dhaka',
          postalCode: '1213',
          country: 'Bangladesh',
        },
        deliveryMethod: 'STANDARD',
        subtotal: 48500,
        shippingFee: 0,
        discountAmount: 0,
        totalAmount: 48500,
        paymentMethod: 'COD',
        paymentStatus: 'PENDING',
        orderStatus: 'CONFIRMED',
        statusHistory: [
          { status: 'CONFIRMED', note: 'Order placed with COD', updatedAt: daysAgo(0) },
        ],
        createdAt: daysAgo(0),
        updatedAt: daysAgo(0),
      },
    ]);
  }

  const nextYear = new Date();
  nextYear.setFullYear(nextYear.getFullYear() + 1);

  await Coupon.create([
    {
      code: 'ROSE10',
      description: '10% off up to ৳1,500 on orders above ৳1,000',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 1000,
      maxDiscount: 1500,
      expiresAt: nextYear,
      isActive: true,
    },
    {
      code: 'WELCOME500',
      description: 'Flat ৳500 off on orders above ৳3,000',
      discountType: 'FIXED',
      discountValue: 500,
      minOrderAmount: 3000,
      expiresAt: nextYear,
      isActive: true,
    },
  ]);

  console.log(`Seeded ${products.length} products, 6 categories, and 2 coupons successfully!`);
};

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase({ clearExisting: true }))
    .then(() => mongoose.disconnect())
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
