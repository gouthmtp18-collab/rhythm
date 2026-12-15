import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "./config/db.js";
import logger from "./config/logger.js";
import Product from "./models/Product.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({
  path: path.join(__dirname, ".env"),
});

const products = [
  {
    id: 1,
    name: "Fender Player Stratocaster",
    brand: "Fender",
    category: "electric",
    price: 45000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795626495/3b97385de8e146d0ff50440ce6a38c54.jpg",
  },
  {
    id: 2,
    name: "Yamaha F310 Acoustic",
    brand: "Yamaha",
    category: "acoustic",
    price: 18000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795627505/50e96f67fd4f9c35336b496e2ccb00dc_1.jpg",
  },
  {
    id: 3,
    name: "Yamaha TRBX174 Bass",
    brand: "Yamaha",
    category: "bass",
    price: 32000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795627657/b76e14585e8ab97da1f10688d16c6390.jpg",
  },
  {
    id: 4,
    name: "Fender Squier Debut Stratocaster",
    brand: "Fender",
    category: "electric",
    price: 19200,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795627910/285139206f19dba6e5bb2cbc95af4341.jpg",
  },

  

  {
    id: 5,
    name: "Ibanez GRG170DX Electric Guitar",
    brand: "Ibanez",
    category: "electric",
    price: 25000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628289/e18b51f94779670794fc2fd1e3779cc6.jpg",
  },
  {
    id: 6,
    name: "Epiphone Les Paul Special",
    brand: "Epiphone",
    category: "electric",
    price: 28000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628347/393eec1516b6f3afaa7c365b167af785.jpg",
  },
  {
    id: 7,
    name: "Cort AD810 Acoustic Guitar",
    brand: "Cort",
    category: "acoustic",
    price: 16500,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628396/d78513964a30540ea82fb8c2d1a3105e.jpg",
  },
  {
    id: 8,
    name: "Yamaha Pacifica 112V",
    brand: "Yamaha",
    category: "electric",
    price: 35000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628467/bdfe78414e43be1e0c6fa70bd96dc697.jpg",
  },
  {
    id: 9,
    name: "Jackson JS11 Dinky",
    brand: "Jackson",
    category: "electric",
    price: 22000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628503/241344030ce2d317dea4897f0ed69ebd.jpg",
  },
  {
    id: 10,
    name: "Kadence Frontier Acoustic Guitar",
    brand: "Kadence",
    category: "acoustic",
    price: 7500,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628546/0940f3a0f8fc0bf41e90e7a663e9f1fe.jpg",
  },
  {
    id: 11,
    name: "Ibanez GSR200 Bass Guitar",
    brand: "Ibanez",
    category: "bass",
    price: 28000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628657/cba32d0817429a21ad8168e5752614a9_1.jpg",
  },
  {
    id: 12,
    name: "Fender Squier Affinity Jazz Bass",
    brand: "Fender",
    category: "bass",
    price: 35000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628698/d081c05dc21211936ca5241e1adaf09a.jpg",
  },
  {
    id: 13,
    name: "Cort Action Bass Plus",
    brand: "Cort",
    category: "bass",
    price: 26000,
    image: "https://res.cloudinary.com/j57ivq4p/image/upload/v1795628750/be2458eaf8f934dc5fba91290c15c255.jpg",
  },

];

async function seedProducts() {
  try {
    // Connect to MongoDB
    await connectDB();

    logger.info("Transferring products...");

    // Insert or update products
    const result = await Product.bulkWrite(
      products.map((product) => ({
        updateOne: {
          filter: {
            id: product.id,
          },

          update: {
            $set: {
              id: product.id,
              name: product.name,
              brand: product.brand,
              category: product.category,
              price: product.price,
              image: product.image,
              description: product.description || "",
              stock: product.stock ?? 0,
            },
          },

          upsert: true,
        },
      }))
    );

    logger.info(
      { inserted: result.upsertedCount, updated: result.modifiedCount },
      "Products transferred successfully"
    );
  } catch (error) {
    logger.error({ err: error }, "Product transfer failed");
  } finally {
    await mongoose.disconnect();
    logger.info("MongoDB connection closed");
  }
}

seedProducts();
