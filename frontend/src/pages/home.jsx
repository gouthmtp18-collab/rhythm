
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  ArrowRight,
  Truck,
  ShieldCheck,
  RotateCcw,
  Headphones,
  Heart,
  Plus,
} from "lucide-react";

import { useCart } from "../context/cartContext";

const categories = [
  {
    title: "Electric Guitars",
    subtitle: "Find your signature sound",
    slug: "electric",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795612198/photo-1564186763535-ebb21ef5277f.avif",
  },
  {
    title: "Acoustic Guitars",
    subtitle: "Pure sound. Natural feel.",
    slug: "acoustic",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795612198/photo-1510915361894-db8b60106cb1.avif",
  },
  {
    title: "Bass Guitars",
    subtitle: "Feel every low note",
    slug: "bass",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795612198/photo-1498038432885-c6f3f1b912ee.avif",
  },
];

const fallbackProducts = [
  {
    brand: "FENDER",
    name: "Player II Stratocaster",
    description: "Electric Guitar · 3-Color Sunburst",
    price: 64990,
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795617690/a376b2e9e242190cdb802260be16d6d2.jpg",
    label: "BESTSELLER",
    rating: 4.9,
  },
  {
    brand: "YAMAHA",
    name: "F310 Acoustic Guitar",
    description: "Acoustic Guitar · Natural",
    price: 12990,
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795616997/50e96f67fd4f9c35336b496e2ccb00dc.jpg",
    label: "STAFF PICK",
    rating: 4.8,
  },
  {
    brand: "GIBSON",
    name: "Les Paul Standard",
    description: "Electric Guitar · Heritage Cherry",
    price: 189990,
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795617418/download.png",
    label: "POPULAR",
    rating: 4.9,
  },
  {
    brand: "IBANEZ",
    name: "GSR200 Bass Guitar",
    description: "Bass Guitar · Black",
    price: 24990,
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795617610/cba32d0817429a21ad8168e5752614a9.jpg",
    label: "TOP RATED",
    rating: 4.7,
  },
];

const reviews = [
  {
    text: "My guitar arrived perfectly packed and ready to play. The sound is amazing and the team helped me choose the right instrument.",
    name: "Alex M.",
    role: "Guitarist · Verified buyer",
  },
  {
    text: "I bought my first acoustic guitar here. The advice was honest, the delivery was quick, and the guitar is beautiful.",
    name: "Priya S.",
    role: "Beginner guitarist · Verified buyer",
  },
  {
    text: "Great collection of guitars and excellent customer support. I found exactly the guitar I was looking for.",
    name: "Daniel R.",
    role: "Musician · Verified buyer",
  },
];

const articles = [
  {
    category: "THE BUYING GUIDE",
    title: "Your first electric guitar. The right place to start.",
    image:
     "https://res.cloudinary.com/j57ivq4p/image/upload/v1795617891/69ca15284edb13ec138802685c0b9d30.jpg"
  },
  {
    category: "GUITAR NOTES",
    title: "How to choose an acoustic guitar.",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795622212/a906fe282c9b74ef6ef20778ee9f89d6.jpg",
  },
  {
    category: "BASS NOTES",
    title: "Understanding the sound of bass guitars.",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795623790/fa2affbdbaee54c0e1a34cf4dcfbf08c.jpg",
  },
];

function Home() {
  const navigate = useNavigate();
  const { addToCart } = useCart();

  const [storeProducts, setStoreProducts] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [activeTab, setActiveTab] = useState("Bestsellers");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/products");
        const data = await response.json();
        if (response.ok && data.success && Array.isArray(data.products)) {
          setStoreProducts(data.products);
        }
      } catch {
        // Fallback showcase items are used if backend is unreachable
      }
    };

    fetchProducts();
  }, []);

  const toggleWishlist = (productName) => {
    setWishlist((previous) =>
      previous.includes(productName)
        ? previous.filter((item) => item !== productName)
        : [...previous, productName]
    );
  };

  const handleAddToCart = (product) => {
    if (product._id) {
      if (typeof product.stock === "number" && product.stock <= 0) {
        alert("This product is currently out of stock.");
        return;
      }
      addToCart(product);
      alert(`${product.name} added to cart!`);
      return;
    }

    navigate(`/products?search=${encodeURIComponent(product.name)}`);
  };

  const baseProducts = storeProducts.length > 0 ? storeProducts : fallbackProducts;
  const visibleProducts = baseProducts
    .filter((product) => {
      if (activeTab === "Under ₹25,000") {
        return Number(product.price || 0) <= 25000;
      }
      return true;
    })
    .slice(0, 4);

  const handleNewsletter = (event) => {
    event.preventDefault();

    if (!email.trim()) return;

    alert("Thanks for subscribing to RhyThm!");
    setEmail("");
  };

  return (
    <div className="w-full max-w-full overflow-hidden bg-[#080808] text-[#f4f4f4]">
      {/* Announcement */}
      <div className="flex items-center justify-center gap-2 bg-[#ff5145] px-4 py-2.5 text-center text-[11px] font-bold tracking-[1.5px] text-white">
        <span>GREAT GEAR. NO EXTRA MILES. FREE SHIPPING ON ORDERS ₹9,990+</span>
        <ArrowRight size={12} />
      </div>

      {/* Hero */}
      <section className="relative flex min-h-[540px] sm:min-h-[580px] items-center overflow-hidden bg-[#050707] px-[4.5%] py-16">
        <div
          className="absolute inset-0 opacity-90 bg-cover bg-no-repeat"
          style={{
            backgroundImage:
              "linear-gradient(90deg, #080808 0%, rgba(8,8,8,0.95) 25%, rgba(8,8,8,0.35) 60%, rgba(8,8,8,0.1) 100%), url('https://images.unsplash.com/photo-1564186763535-ebb21ef5277f?auto=format&fit=crop&w=1800&q=90')",
            backgroundPosition: "center 45%",
          }}
        />

        <div className="relative z-10 max-w-[650px]">
          <p className="mb-4 text-[10px] font-semibold tracking-[1.5px] text-[#999999]">
            / FOR THE SOUND YOU HAVE IN MIND
          </p>

          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold leading-[1.08] tracking-tight text-white">
            Find your sound.
            <br />
            Make it yours.
          </h1>

          <p className="mt-5 max-w-lg text-sm sm:text-base leading-relaxed text-zinc-300">
            Extraordinary guitars. Expert advice.
            Everything you need to find your sound
            and play with confidence.
          </p>

          <Link
            to="/products"
            className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#ff5145] px-7 py-3.5 text-sm font-bold text-white transition hover:bg-[#e94338] hover:-translate-y-0.5"
          >
            Explore guitars
            <ArrowRight size={16} />
          </Link>

          <div className="mt-10 flex items-center gap-2.5">
            <span className="h-1 w-7 rounded-full bg-[#ff5145]" />
            <span className="h-1 w-2.5 rounded-full bg-white/30" />
            <span className="h-1 w-2.5 rounded-full bg-white/30" />
            <small className="ml-2 text-[11px] font-semibold tracking-widest text-zinc-400">
              01 / 03
            </small>
          </div>
        </div>

        <div className="hidden md:block absolute right-[4.5%] bottom-8 z-10 text-right">
          <small className="text-[10px] tracking-[2px] text-[#ff5145] font-semibold">
            THE ELECTRIC COLLECTION
          </small>
          <p className="mt-1 text-xs text-zinc-300">
            Built to be played. Designed to inspire. ↗
          </p>
        </div>
      </section>

      {/* Benefits */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-y border-white/8 bg-[#0c0c0e] px-[4.5%] py-8">
        <div className="flex items-center gap-4">
          <Truck className="shrink-0 text-[#ff5145]" size={24} />
          <div>
            <strong className="block text-sm text-white">
              Free shipping over ₹9,990
            </strong>
            <small className="text-xs text-zinc-400">
              Your next guitar, delivered.
            </small>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ShieldCheck className="shrink-0 text-[#ff5145]" size={24} />
          <div>
            <strong className="block text-sm text-white">
              Only the real thing
            </strong>
            <small className="text-xs text-zinc-400">
              100% authentic guitars.
            </small>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <RotateCcw className="shrink-0 text-[#ff5145]" size={24} />
          <div>
            <strong className="block text-sm text-white">
              30-day easy returns
            </strong>
            <small className="text-xs text-zinc-400">
              Find your fit. Play with confidence.
            </small>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Headphones className="shrink-0 text-[#ff5145]" size={24} />
          <div>
            <strong className="block text-sm text-white">
              Players, here for you
            </strong>
            <small className="text-xs text-zinc-400">
              Real advice from real guitarists.
            </small>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="px-[4.5%] py-16 sm:py-20" id="categories">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[1.5px] text-[#ff5145]">
              / YOUR NEXT CHAPTER STARTS HERE
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Every way to play guitar.
            </h2>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 transition hover:text-[#ff5145]"
          >
            Shop all guitars <ArrowRight size={14} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {categories.map((category) => (
            <Link
              to={`/products?category=${category.slug}`}
              key={category.title}
              className="group overflow-hidden rounded-2xl border border-white/8 bg-[#121215] transition hover:border-[#ff5145]/50"
            >
              <div className="h-60 overflow-hidden bg-black">
                <img
                  src={category.image}
                  alt={category.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </div>

              <div className="flex items-center justify-between p-5">
                <div>
                  <h3 className="text-lg font-bold text-white">
                    {category.title}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    {category.subtitle}
                  </p>
                </div>

                <ArrowRight
                  size={17}
                  className="text-zinc-400 transition group-hover:translate-x-1 group-hover:text-[#ff5145]"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Brands */}
      <section
        className="border-y border-white/8 bg-[#0e0e11] px-[4.5%] py-12 text-center"
        id="brands"
      >
        <p className="mb-8 text-[11px] font-semibold tracking-[2px] text-zinc-400">
          ICONIC GUITAR BRANDS. AUTHENTIC SOUND. AUTHORIZED DEALERS.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-8 sm:gap-14 text-xl sm:text-2xl font-extrabold tracking-tight text-zinc-300">
          <span className="italic font-serif">Fender</span>
          <span className="tracking-widest">YAMAHA</span>
          <span className="font-serif">Gibson</span>
          <span className="font-light tracking-wide">Taylor</span>
          <span className="tracking-wider">Ibanez</span>
          <span className="font-semibold">Cort</span>
        </div>
      </section>

      {/* Products */}
      <section className="px-[4.5%] py-16 sm:py-20" id="products">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[1.5px] text-[#ff5145]">
              / GOOD GEAR. GREAT POSSIBILITIES.
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Better Price. Better Music.
            </h2>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 transition hover:text-[#ff5145]"
          >
            Shop all guitars <ArrowRight size={14} />
          </Link>
        </div>

        <div className="mb-8 flex flex-wrap gap-2.5">
          {["Bestsellers", "New arrivals", "Staff picks", "Under ₹25,000"].map(
            (tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  activeTab === tab
                    ? "border-[#ff5145] bg-[#ff5145] text-white"
                    : "border-white/10 bg-[#141418] text-zinc-300 hover:border-[#ff5145]/60"
                }`}
              >
                {tab}
              </button>
            )
          )}
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => {
            const productKey = product._id || product.name;
            const formattedPrice = `₹${Number(product.price || 0).toLocaleString("en-IN")}`;
            const inStock =
              product.stock === undefined || Number(product.stock) > 0;

            return (
              <article
                key={productKey}
                className="flex flex-col overflow-hidden rounded-2xl border border-white/8 bg-[#121215] transition hover:border-[#ff5145]/50"
              >
                <div className="relative flex h-64 items-center justify-center bg-[#19191d] p-5">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="max-h-full max-w-full object-contain"
                  />

                  <span className="absolute top-3.5 left-3.5 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white">
                    {product.label || "FEATURED"}
                  </span>

                  <button
                    aria-label="Add to wishlist"
                    onClick={() => toggleWishlist(product.name)}
                    className={`absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/60 transition cursor-pointer ${
                      wishlist.includes(product.name)
                        ? "text-[#ff5145]"
                        : "text-zinc-300 hover:text-[#ff5145]"
                    }`}
                  >
                    <Heart
                      size={16}
                      fill={
                        wishlist.includes(product.name)
                          ? "currentColor"
                          : "none"
                      }
                    />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[10px] font-bold tracking-widest text-[#ff5145] uppercase">
                    {product.brand || "RHYTHM"}
                  </p>

                  <h3 className="mt-1 text-base font-bold text-white">
                    {product.name}
                  </h3>

                  <p className="mt-1 line-clamp-2 text-xs text-zinc-400">
                    {product.description || product.category}
                  </p>

                  <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-400">
                    <span>★★★★★</span>
                    <small className="text-zinc-400">
                      {product.rating || 4.8}
                    </small>
                  </div>

                  <div className="mt-auto flex items-center justify-between pt-5">
                    <div>
                      <strong className="block text-lg font-bold text-white">
                        {formattedPrice}
                      </strong>
                      <small
                        className={`text-[11px] ${
                          inStock ? "text-emerald-400" : "text-red-400"
                        }`}
                      >
                        {inStock
                          ? "● In stock · Ready to ship"
                          : "● Out of stock"}
                      </small>
                    </div>

                    <button
                      aria-label="Add to cart"
                      disabled={!inStock}
                      onClick={() => handleAddToCart(product)}
                      className="flex h-10 w-10 items-center justify-center rounded-full bg-[#ff5145] text-white transition hover:bg-[#e94338] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Plus size={17} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Reviews */}
      <section className="border-t border-white/8 bg-[#0c0c0e] px-[4.5%] py-16 sm:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[1.5px] text-[#ff5145]">
              / THE WORD ON THE STREET
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Good guitars. Better company.
            </h2>
          </div>

          <a
            href="#reviews"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 transition hover:text-[#ff5145]"
          >
            4.9 / 5 from 1,200+ reviews <ArrowRight size={14} />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3" id="reviews">
          {reviews.map((review) => (
            <article
              key={review.name}
              className="flex flex-col justify-between rounded-2xl border border-white/8 bg-[#131317] p-6"
            >
              <div>
                <div className="mb-4 flex items-center justify-between text-amber-400">
                  <span>★★★★★</span>
                  <ShieldCheck size={15} className="text-emerald-400" />
                </div>

                <p className="text-sm leading-relaxed text-zinc-300">
                  "{review.text}"
                </p>
              </div>

              <div className="mt-6 flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ff5145]/15 text-sm font-bold text-[#ff5145]">
                  {review.name.charAt(0)}
                </span>

                <div>
                  <strong className="block text-sm text-white">
                    {review.name}
                  </strong>
                  <small className="text-xs text-zinc-400">{review.role}</small>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Guitar Journal */}
      <section className="px-[4.5%] py-16 sm:py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold tracking-[1.5px] text-[#ff5145]">
              / A LITTLE INSPIRATION GOES A LONG WAY
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              Stay in tune.
            </h2>
          </div>

          <a
            href="#journal"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-300 transition hover:text-[#ff5145]"
          >
            Explore the journal <ArrowRight size={14} />
          </a>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3" id="journal">
          {articles.map((article) => (
            <article key={article.title} className="group">
              <a
                href="#journal"
                className="block h-56 overflow-hidden rounded-2xl border border-white/8 bg-[#121215]"
              >
                <img
                  src={article.image}
                  alt={article.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              </a>

              <div className="mt-4 flex items-center justify-between text-[11px] font-semibold tracking-wider text-zinc-400">
                <span className="text-[#ff5145]">{article.category}</span>
                <small>5 MIN READ</small>
              </div>

              <a
                href="#journal"
                className="mt-2 flex items-center justify-between gap-3 text-white transition group-hover:text-[#ff5145]"
              >
                <h3 className="text-base font-bold leading-snug">
                  {article.title}
                </h3>
                <ArrowRight size={16} className="shrink-0" />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="grid grid-cols-1 lg:grid-cols-2 items-center gap-8 border-y border-white/8 bg-[#121216] px-[4.5%] py-14">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white">
            Your inbox. With better tone.
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Fresh guitars, good reads, and exclusive offers.
            No noise. Just the good stuff.
          </p>
        </div>

        <form
          onSubmit={handleNewsletter}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              placeholder="Enter your email address"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="flex-1 rounded-full border border-white/15 bg-[#080808] px-5 py-3 text-sm text-white placeholder-zinc-500 outline-none focus:border-[#ff5145]"
            />

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ff5145] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#e94338] cursor-pointer"
            >
              Stay in tune <ArrowRight size={15} />
            </button>
          </div>

          <small className="text-xs text-zinc-500">
            By subscribing, you agree to our Privacy Policy.
          </small>
        </form>
      </section>

      {/* Footer */}
      <footer className="bg-[#080808] px-[4.5%] pt-14 pb-8" id="contact">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4 pb-12 border-b border-white/8">
          <div className="space-y-3">
            <a href="/" className="inline-flex items-center gap-2.5 text-white">
              <span className="text-3xl font-extrabold tracking-tighter text-[#f32d27]">
                R<span className="text-base">Ⅱ</span>
              </span>
              <strong className="text-xl">RhyThm</strong>
            </a>

            <p className="text-xs leading-relaxed text-zinc-400">
              For the first-timers. The late-night players.
              The ones who can't put it down. Find your
              perfect guitar at RhyThm.
            </p>

            <a
              href="mailto:hello@rhythm.music"
              className="block text-sm font-medium text-[#ff5145] hover:underline"
            >
              hello@rhythm.music
            </a>

            <small className="block text-xs text-zinc-500">
              Talk guitars with us · Mon-Sat, 10am-7pm
            </small>

            <div className="flex items-center gap-2.5 pt-2">
              <a
                href="#instagram"
                aria-label="Instagram"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-xs font-bold text-zinc-300 hover:border-[#ff5145] hover:text-[#ff5145]"
              >
                IG
              </a>

              <a
                href="#youtube"
                aria-label="YouTube"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-xs font-bold text-zinc-300 hover:border-[#ff5145] hover:text-[#ff5145]"
              >
                YT
              </a>

              <a
                href="#facebook"
                aria-label="Facebook"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-xs font-bold text-zinc-300 hover:border-[#ff5145] hover:text-[#ff5145]"
              >
                FB
              </a>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-zinc-400">
            <h4 className="mb-1 text-sm font-bold text-white">Shop guitars</h4>
            <a href="#categories" className="hover:text-[#ff5145]">Electric guitars</a>
            <a href="#categories" className="hover:text-[#ff5145]">Acoustic guitars</a>
            <a href="#categories" className="hover:text-[#ff5145]">Bass guitars</a>
            <a href="#products" className="hover:text-[#ff5145]">Best sellers</a>
            <a href="#products" className="hover:text-[#ff5145]">New arrivals</a>
            <a href="#products" className="hover:text-[#ff5145]">Guitar accessories</a>
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-zinc-400">
            <h4 className="mb-1 text-sm font-bold text-white">We're here to help</h4>
            <a href="#contact" className="hover:text-[#ff5145]">Contact us</a>
            <a href="#shipping" className="hover:text-[#ff5145]">Shipping & delivery</a>
            <a href="#returns" className="hover:text-[#ff5145]">Returns & exchanges</a>
            <a href="#tracking" className="hover:text-[#ff5145]">Track your order</a>
            <a href="#warranty" className="hover:text-[#ff5145]">Warranty & repairs</a>
            <a href="#faq" className="hover:text-[#ff5145]">FAQs</a>
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-zinc-400">
            <h4 className="mb-1 text-sm font-bold text-white">Inside RhyThm</h4>
            <a href="#story" className="hover:text-[#ff5145]">Our story</a>
            <a href="#stores" className="hover:text-[#ff5145]">Visit the store</a>
            <a href="#journal" className="hover:text-[#ff5145]">The journal</a>
            <a href="#brands" className="hover:text-[#ff5145]">Our brands</a>
            <a href="#giftcards" className="hover:text-[#ff5145]">Gift cards</a>
            <Link to="/admin-login" className="hover:text-[#ff5145]">Admin</Link>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
          <small>
            © 2026 RhyThm. All rights reserved. Made for guitar players.
          </small>

          <div className="flex items-center gap-5">
            <a href="#privacy" className="hover:text-white">Privacy policy</a>
            <a href="#terms" className="hover:text-white">Terms of service</a>
          </div>

          <small>VISA · Mastercard · PayPal · UPI</small>
        </div>
      </footer>
    </div>
  );
}

export default Home;
