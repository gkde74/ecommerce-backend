require("dotenv").config();
const mongoose = require("mongoose");
const Category = require("../src/models/Category");
const Product = require("../src/models/Product");
const File = require("../src/models/File");
const User = require("../src/models/User");

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Connected");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

const seedDatabase = async () => {
  try {
    // Clear existing data
    await Category.deleteMany({});
    await Product.deleteMany({});
    await File.deleteMany({});
    await User.deleteMany({});

    // Helper function to generate slug
    const generateSlug = (name) => {
      return name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
    };

    // Create categories with slugs
    const categories = await Category.insertMany([
      {
        name: "Electronics",
        slug: generateSlug("Electronics"),
        description: "Electronic devices and gadgets",
        icon: "📱",
      },
      {
        name: "Fashion",
        slug: generateSlug("Fashion"),
        description: "Clothing and accessories",
        icon: "👕",
      },
      {
        name: "Books",
        slug: generateSlug("Books"),
        description: "Books and literature",
        icon: "📚",
      },
      {
        name: "Home & Kitchen",
        slug: generateSlug("Home & Kitchen"),
        description: "Home and kitchen items",
        icon: "🏠",
      },
      {
        name: "Sports",
        slug: generateSlug("Sports"),
        description: "Sports and outdoor equipment",
        icon: "⚽",
      },
    ]);

    console.log(`✓ Created ${categories.length} categories`);

    // Create sample user
    const user = await User.create({
      name: "Admin User",
      email: "admin@example.com",
      password: "password123",
      phone: "9876543210",
      role: "admin",
    });

    console.log("✓ Created admin user");

    // Create sample file assets
    const files = await File.insertMany([
      {
        filename: "iphone-15-pro.jpg",
        url: "https://via.placeholder.com/300x300?text=iPhone+15+Pro",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "galaxy-s24.jpg",
        url: "https://via.placeholder.com/300x300?text=Galaxy+S24",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "t-shirt.jpg",
        url: "https://via.placeholder.com/300x300?text=T-Shirt",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "denim-jeans.jpg",
        url: "https://via.placeholder.com/300x300?text=Denim+Jeans",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "lean-startup.jpg",
        url: "https://via.placeholder.com/300x300?text=Lean+Startup",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "cookware-set.jpg",
        url: "https://via.placeholder.com/300x300?text=Cookware+Set",
        mimeType: "image/jpeg",
        fileType: "image",
      },
      {
        filename: "cricket-bat.jpg",
        url: "https://via.placeholder.com/300x300?text=Cricket+Bat",
        mimeType: "image/jpeg",
        fileType: "image",
      },
    ]);

    const products = [
      {
        name: "iPhone 15 Pro",
        slug: generateSlug("iPhone 15 Pro"),
        description: "Latest Apple smartphone with advanced features and camera",
        price: 99999,
        discountPrice: 89999,
        category: categories[0]._id,
        stock: 50,
        sku: "IPHONE15PRO",
        rating: 4.8,
        numReviews: 250,
        isNew: true,
        isFeatured: true,
        images: [files[0]._id],
        thumbnail: files[0]._id,
      },
      {
        name: "Samsung Galaxy S24",
        slug: generateSlug("Samsung Galaxy S24"),
        description: "Flagship Android smartphone with latest tech",
        price: 79999,
        discountPrice: 69999,
        category: categories[0]._id,
        stock: 40,
        sku: "SAMSUNG24",
        rating: 4.7,
        numReviews: 180,
        isFeatured: true,
        images: [files[1]._id],
        thumbnail: files[1]._id,
      },
      {
        name: "Premium Cotton T-Shirt",
        slug: generateSlug("Premium Cotton T-Shirt"),
        description: "Comfortable 100% cotton t-shirt for daily wear",
        price: 999,
        discountPrice: 499,
        category: categories[1]._id,
        stock: 200,
        sku: "TSHIRT001",
        rating: 4.5,
        numReviews: 120,
        isNew: true,
        images: [files[2]._id],
        thumbnail: files[2]._id,
      },
      {
        name: "Denim Jeans",
        slug: generateSlug("Denim Jeans"),
        description: "Classic blue denim jeans",
        price: 2499,
        discountPrice: 1999,
        category: categories[1]._id,
        stock: 150,
        sku: "JEANS001",
        rating: 4.6,
        numReviews: 95,
        images: [files[3]._id],
        thumbnail: files[3]._id,
      },
      {
        name: "The Lean Startup",
        slug: generateSlug("The Lean Startup"),
        description: "Build successful businesses with minimum viable products",
        price: 599,
        category: categories[2]._id,
        stock: 100,
        sku: "BOOK001",
        rating: 4.9,
        numReviews: 450,
        isFeatured: true,
        images: [files[4]._id],
        thumbnail: files[4]._id,
      },
      {
        name: "Stainless Steel Cookware Set",
        slug: generateSlug("Stainless Steel Cookware Set"),
        description: "5-piece non-stick cookware set",
        price: 4999,
        discountPrice: 3499,
        category: categories[3]._id,
        stock: 75,
        sku: "COOKWARE001",
        rating: 4.4,
        numReviews: 230,
        images: [files[5]._id],
        thumbnail: files[5]._id,
      },
      {
        name: "Professional Cricket Bat",
        slug: generateSlug("Professional Cricket Bat"),
        description: "High-quality willow cricket bat",
        price: 3999,
        discountPrice: 2999,
        category: categories[4]._id,
        stock: 60,
        sku: "CRICKET001",
        rating: 4.7,
        numReviews: 180,
        images: [files[6]._id],
        thumbnail: files[6]._id,
      },
    ];

    // Insert products
    const insertedProducts = await Product.insertMany(products);
    console.log(`✓ Created ${insertedProducts.length} products`);

    console.log("\n✅ Database seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error("Error seeding database:", error);
    process.exit(1);
  }
};

connectDB().then(seedDatabase);
