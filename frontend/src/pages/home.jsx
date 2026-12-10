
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
import { useWishlist } from "../context/wishlistContext";
import { useModal } from "../context/modalContext";
import { parseJsonResponse } from "../context/apiHelper";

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

const heroSlides = [
  {
    eyebrow: "/ FOR THE SOUND YOU HAVE IN MIND",
    titleLine1: "Find your sound.",
    titleLine2: "Make it yours.",
    description:
      "Extraordinary guitars. Expert advice. Everything you need to find your sound and play with confidence.",
    buttonText: "Explore guitars",
    buttonLink: "/products",
    captionLabel: "THE ELECTRIC COLLECTION",
    captionText: "Built to be played. Designed to inspire. ↗",
    image:
      "https://images.unsplash.com/photo-1564186763535-ebb21ef5277f?auto=format&fit=crop&w=1800&q=90",
  },
  {
    eyebrow: "/ PURE ACOUSTIC RESONANCE",
    titleLine1: "Warm tone.",
    titleLine2: "Natural feel.",
    description:
      "Handpicked spruce and mahogany acoustics crafted for effortless playability and rich, room-filling sound.",
    buttonText: "Shop acoustic",
    buttonLink: "/products?category=acoustic",
    captionLabel: "THE ACOUSTIC COLLECTION",
    captionText: "Handcrafted woods. Timeless acoustic tone. ↗",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795612198/photo-1510915361894-db8b60106cb1.avif",
  },
  {
    eyebrow: "/ DEEP GROOVE & PRECISION",
    titleLine1: "Feel every",
    titleLine2: "low note.",
    description:
      "Stage-ready bass guitars built for tight punch, studio clarity, and unmistakable bottom-end presence.",
    buttonText: "Shop bass",
    buttonLink: "/products?category=bass",
    captionLabel: "THE BASS COLLECTION",
    captionText: "Deep punch. Built for the stage. ↗",
    image:
      "https://res.cloudinary.com/j57ivq4p/image/upload/v1795612198/photo-1498038432885-c6f3f1b912ee.avif",
  },
];

function Home() {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, mutatingIds, toggleWishlistItem, showWishlistModal } =
    useWishlist();
  const { showAlert } = useModal();

  const [storeProducts, setStoreProducts] = useState([]);
  const [activeTab, setActiveTab] = useState("Bestsellers");
  const [email, setEmail] = useState("");
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState(null);

  useEffect(() => {
    if (isHeroPaused) return undefined;

    const timer = setInterval(() => {
      setActiveSlide((previous) => (previous + 1) % heroSlides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [isHeroPaused]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch("http://localhost:5000/api/products");
        const data = await parseJsonResponse(response);
        if (response.ok && data.success && Array.isArray(data.products)) {
          setStoreProducts(data.products);
        }
      } catch {
        // Fallback showcase items are used if backend is unreachable
      }
    };

    fetchProducts();
  }, []);

  const toggleWishlist = async (product) => {
    if (!product?._id) {
      navigate(`/products?search=${encodeURIComponent(product?.name || "")}`);
      return;
    }

    const result = await toggleWishlistItem(product);
    if (result?.reason === "UNAUTHORIZED") {
      navigate("/login");
    }
  };

  const handleAddToCart = (product) => {
    if (product._id) {
      if (typeof product.stock === "number" && product.stock <= 0) {
        showWishlistModal({
          type: "error",
          title: "Out of Stock",
          message: "This product is currently out of stock.",
          product,
        });
        return;
      }
      const cartResult = addToCart(product);
      if (!cartResult?.ok) return;
      showWishlistModal({
        type: "moved_to_cart",
        title: "Added to Cart",
        message: `${product.name} has been added to your cart.`,
        product,
        actionTarget: "cart",
      });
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

    showAlert({
      type: "success",
      title: "Subscribed!",
      message: "Thanks for subscribing to RhyThm!",
    });
    setEmail("");
  };

  return (
    <div className="w-full max-w-full bg-[#080808] text-[#f4f4f4] overflow-hidden font-['Inter',sans-serif]">
      {/* Announcement */}
      <div className="min-h-[30px] py-[7px] px-[12px] bg-[#f32d27] flex items-center justify-center gap-[12px] text-[10px] max-[600px]:text-[8px] max-[600px]:leading-[1.4] font-semibold tracking-[0.5px] text-center">
        GREAT GEAR. NO EXTRA MILES. FREE SHIPPING ON ORDERS ₹9,990+
        <ArrowRight size={12} />
      </div>

      
      {/* Hero */}
      <section
        className="relative overflow-hidden bg-[#050707]"
        onMouseEnter={() => setIsHeroPaused(true)}
        onMouseLeave={() => setIsHeroPaused(false)}
        onTouchStart={(event) =>
          setTouchStartX(event.changedTouches[0]?.clientX ?? null)
        }
        onTouchEnd={(event) => {
          if (touchStartX === null) return;
          const touchEndX = event.changedTouches[0]?.clientX ?? touchStartX;
          const deltaX = touchStartX - touchEndX;
          if (Math.abs(deltaX) > 45) {
            setActiveSlide((previous) =>
              deltaX > 0
                ? (previous + 1) % heroSlides.length
                : (previous - 1 + heroSlides.length) % heroSlides.length
            );
          }
          setTouchStartX(null);
        }}
      >
        <div
          className="flex w-full transition-transform duration-700 ease-in-out"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {heroSlides.map((slide, slideIndex) => (
            <div
              key={slide.captionLabel}
              className="w-full shrink-0 min-h-[580px] max-[900px]:min-h-[500px] max-[600px]:min-h-[520px] max-[600px]:items-start max-[600px]:pt-[70px] max-[600px]:px-[5%] max-[600px]:pb-[40px] relative flex items-center px-[4.5%] overflow-hidden bg-[#050707]"
            >
              <div
                className="absolute inset-0 opacity-90 max-[600px]:opacity-65 bg-cover bg-no-repeat bg-[center_45%] max-[600px]:bg-[60%_center]"
                style={{
                  backgroundImage: `linear-gradient(90deg, #080808 0%, rgba(8, 8, 8, 0.95) 25%, rgba(8, 8, 8, 0.35) 60%, rgba(8, 8, 8, 0.1) 100%), url('${slide.image}')`,
                }}
              />

              <div className="relative z-[1] max-w-[650px]">
                <p className="text-[10px] text-[#999] tracking-[1.5px] mb-[24px] first-letter:text-[#f32d27]">
                  {slide.eyebrow}
                </p>

                <h1 className="text-[clamp(42px,6vw,82px)] max-[600px]:text-[48px] font-normal leading-[1.02] tracking-[-4px] max-[600px]:tracking-[-2px]">
                  {slide.titleLine1}
                  <br />
                  {slide.titleLine2}
                </h1>

                <p className="text-[#aaa] text-[14px] max-[600px]:text-[12px] leading-[1.7] max-w-[390px] max-[600px]:max-w-[300px] my-[28px]">
                  {slide.description}
                </p>

                <Link
                  to={slide.buttonLink}
                  className="inline-flex items-center gap-[20px] py-[16px] px-[20px] bg-[#f32d27] text-[#f4f4f4] no-underline text-[12px] font-semibold transition-[background] duration-200 hover:bg-[#d9211c]"
                >
                  {slide.buttonText}
                  <ArrowRight size={16} />
                </Link>

                <div className="flex items-center gap-[8px] mt-[82px] max-[600px]:mt-[57px]">
                  {heroSlides.map((dotSlide, dotIndex) => (
                    <button
                      key={dotSlide.captionLabel}
                      type="button"
                      onClick={() => setActiveSlide(dotIndex)}
                      aria-label={`Go to slide ${dotIndex + 1}`}
                      className="py-[8px] px-0 bg-transparent border-0 cursor-pointer flex items-center"
                    >
                      <span
                        className={`block h-[3px] transition-all duration-300 ${
                          activeSlide === dotIndex
                            ? "w-[38px] bg-[#f32d27]"
                            : "w-[18px] bg-[#444] hover:bg-[#777]"
                        }`}
                      />
                    </button>
                  ))}
                  <small className="text-[#777] text-[10px] ml-[10px]">
                    {String(slideIndex + 1).padStart(2, "0")} / 03
                  </small>
                </div>
              </div>

              <div className="absolute right-[4.5%] bottom-[35px] text-right z-[1] max-[600px]:hidden">
                <small className="text-[9px] tracking-[1px] text-[#777]">
                  {slide.captionLabel}
                </small>
                <p className="text-[11px] text-[#ddd] mt-[8px]">
                  {slide.captionText}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="grid grid-cols-4 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1 gap-[25px] py-[28px] px-[4.5%] max-[600px]:px-[5%] bg-[#111] border-y border-[#222]">
        <div className="flex items-center gap-[14px] min-w-0">
          <Truck className="text-[#f32d27] w-[20px] shrink-0" />
          <div className="flex flex-col gap-[7px]">
            <strong className="text-[12px] font-medium">Free shipping over ₹9,990</strong>
            <small className="text-[#777] text-[10px]">Your next guitar, delivered.</small>
          </div>
        </div>

        <div className="flex items-center gap-[14px] min-w-0">
          <ShieldCheck className="text-[#f32d27] w-[20px] shrink-0" />
          <div className="flex flex-col gap-[7px]">
            <strong className="text-[12px] font-medium">Only the real thing</strong>
            <small className="text-[#777] text-[10px]">100% authentic guitars.</small>
          </div>
        </div>

        <div className="flex items-center gap-[14px] min-w-0">
          <RotateCcw className="text-[#f32d27] w-[20px] shrink-0" />
          <div className="flex flex-col gap-[7px]">
            <strong className="text-[12px] font-medium">30-day easy returns</strong>
            <small className="text-[#777] text-[10px]">Find your fit. Play with confidence.</small>
          </div>
        </div>

        <div className="flex items-center gap-[14px] min-w-0">
          <Headphones className="text-[#f32d27] w-[20px] shrink-0" />
          <div className="flex flex-col gap-[7px]">
            <strong className="text-[12px] font-medium">Players, here for you</strong>
            <small className="text-[#777] text-[10px]">Real advice from real guitarists.</small>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-[90px] px-[4.5%] max-[600px]:py-[60px] max-[600px]:px-[5%]" id="categories">
        <div className="flex max-[600px]:flex-col items-end max-[600px]:items-start justify-between gap-[20px] mb-[30px]">
          <div>
            <p className="text-[10px] text-[#999] tracking-[1.5px] mb-[16px] first-letter:text-[#f32d27]">/ YOUR NEXT CHAPTER STARTS HERE</p>
            <h2 className="text-[clamp(28px,3vw,42px)] max-[600px]:text-[30px] font-normal tracking-[-1.5px]">Every way to play guitar.</h2>
          </div>

          <Link to="/products" className="inline-flex items-center gap-[10px] text-[11px] text-[#f4f4f4] no-underline whitespace-nowrap hover:text-[#f32d27]">
            Shop all guitars <ArrowRight size={14} className="text-[#f32d27]" />
          </Link>
        </div>

        <div className="grid grid-cols-3 max-[600px]:grid-cols-1 gap-[12px]">
          {categories.map((category) => (
            <Link
              to={`/products?category=${category.slug}`}
              className="group text-[#f4f4f4] no-underline"
              key={category.title}
            >
              <div className="w-full h-[260px] max-[900px]:h-[210px] max-[600px]:h-[250px] overflow-hidden bg-[#151515]">
                <img
                  src={category.image}
                  alt={category.title}
                  className="w-full h-full block object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
              </div>

              <div className="flex items-center justify-between gap-[15px] py-[20px] px-0">
                <div>
                  <h3 className="text-[15px] font-semibold">{category.title}</h3>
                  <p className="text-[11px] text-[#888] mt-[8px]">{category.subtitle}</p>
                </div>

                <ArrowRight size={17} className="text-[#f32d27] shrink-0" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Brands */}
      <section className="py-[45px] px-[4.5%] max-[600px]:py-[40px] max-[600px]:px-[5%] border-b border-[#222]" id="brands">
        <p className="text-center text-[#666] text-[9px] tracking-[2px] mb-[40px]">
          ICONIC GUITAR BRANDS. AUTHENTIC SOUND. AUTHORIZED DEALERS.
        </p>

        <div className="flex max-[600px]:flex-wrap justify-between max-[600px]:justify-center items-center gap-[25px] max-[600px]:gap-y-[25px] max-[600px]:gap-x-[35px]">
          <span className="text-[#ddd] text-[23px] max-[600px]:text-[18px] font-bold font-[Georgia,serif] italic">Fender</span>
          <span className="text-[#ddd] text-[20px] max-[600px]:text-[18px] font-bold tracking-[2px]">YAMAHA</span>
          <span className="text-[#ddd] text-[23px] max-[600px]:text-[18px] font-bold font-[Georgia,serif] italic">Gibson</span>
          <span className="text-[#ddd] text-[19px] max-[600px]:text-[18px] font-bold">Taylor</span>
          <span className="text-[#ddd] text-[20px] max-[600px]:text-[18px] font-bold">Ibanez</span>
          <span className="text-[#ddd] text-[16px] max-[600px]:text-[18px] font-bold">Cort</span>
        </div>
      </section>

      {/* Products */}
      <section className="py-[90px] px-[4.5%] max-[600px]:py-[60px] max-[600px]:px-[5%] border-b border-[#222]" id="products">
        <div className="flex max-[600px]:flex-col items-end max-[600px]:items-start justify-between gap-[20px] mb-[30px]">
          <div>
            <p className="text-[10px] text-[#999] tracking-[1.5px] mb-[16px] first-letter:text-[#f32d27]">/ GOOD GEAR. GREAT POSSIBILITIES.</p>
            <h2 className="text-[clamp(28px,3vw,42px)] max-[600px]:text-[30px] font-normal tracking-[-1.5px]">Better Price. Better Music.</h2>
          </div>

          <Link to="/products" className="inline-flex items-center gap-[10px] text-[11px] text-[#f4f4f4] no-underline whitespace-nowrap hover:text-[#f32d27]">
            Shop all guitars <ArrowRight size={14} className="text-[#f32d27]" />
          </Link>
        </div>

        <div className="flex gap-[25px] max-[600px]:gap-[18px] border-b border-[#333] mb-[28px] overflow-x-auto">
          {["Bestsellers", "New arrivals", "Staff picks", "Under ₹25,000"].map(
            (tab) => (
              <button
                key={tab}
                className={`shrink-0 bg-transparent border-0 pb-[15px] text-[11px] cursor-pointer ${
                  activeTab === tab
                    ? "text-[#f32d27] border-b-2 border-[#f32d27]"
                    : "text-[#888]"
                }`}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            )
          )}
        </div>

        <div className="grid grid-cols-4 max-[900px]:grid-cols-2 gap-[18px] max-[600px]:gap-[12px]">
          {visibleProducts.map((product) => {
            const productKey = product._id || product.name;
            const formattedPrice = `₹${Number(product.price || 0).toLocaleString("en-IN")}`;
            const inStock = product.stock === undefined || Number(product.stock) > 0;
            const isWishlisted = product._id ? isInWishlist(product._id) : false;

            return (
            <article className="group" key={productKey}>
              <div className="w-full aspect-square relative bg-[#f7f7f7] overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full block object-contain object-center p-[14px] max-[600px]:p-[8px] transition-transform duration-400 group-hover:scale-[1.03]"
                />

                <span className="absolute top-[14px] left-[14px] bg-[#eee] text-[#111] py-[6px] px-[9px] text-[8px] font-bold">{product.label || "FEATURED"}</span>

                <button
                  className={`absolute top-[12px] right-[12px] w-[28px] h-[28px] border-0 rounded-full bg-[#eee] grid place-items-center cursor-pointer disabled:opacity-60 ${
                    isWishlisted ? "text-[#f32d27]" : "text-[#111]"
                  }`}
                  aria-label={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
                  disabled={Boolean(product._id && mutatingIds[String(product._id)])}
                  onClick={() => toggleWishlist(product)}
                >
                  <Heart size={16} fill={isWishlisted ? "currentColor" : "none"} />
                </button>
              </div>

              <div className="py-[18px] px-0">
                <p className="text-[9px] text-[#777] tracking-[1px] mb-[8px]">{product.brand || "RHYTHM"}</p>

                <h3 className="text-[14px] max-[600px]:text-[12px] font-semibold mb-[7px]">{product.name}</h3>

                <p className="text-[11px] max-[600px]:text-[10px] max-[600px]:leading-[1.5] text-[#888]">
                  {product.description || product.category}
                </p>

                <div className="flex items-center gap-[8px] my-[12px]">
                  <span className="text-[#f32d27] text-[13px] tracking-[1px]">★★★★★</span>
                  <small className="text-[#777] text-[10px]">{product.rating || 4.8}</small>
                </div>

                <div className="flex items-center justify-between gap-[12px]">
                  <div>
                    <strong className="block text-[16px] max-[600px]:text-[13px] font-medium">{formattedPrice}</strong>
                    <small className="block text-[#7eaa7b] text-[9px] mt-[8px]">
                      {inStock
                        ? "● In stock · Ready to ship"
                        : "● Out of stock"}
                    </small>
                  </div>

                  <button
                    className="w-[35px] h-[35px] max-[600px]:w-[30px] max-[600px]:h-[30px] shrink-0 bg-transparent text-[#ddd] border border-[#333] grid place-items-center cursor-pointer hover:bg-[#f32d27] hover:border-[#f32d27]"
                    aria-label="Add to cart"
                    disabled={!inStock}
                    onClick={() => handleAddToCart(product)}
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
      <section className="bg-[#111]">
        <div className="py-[90px] px-[4.5%] max-[600px]:py-[60px] max-[600px]:px-[5%]">
          <div className="flex max-[600px]:flex-col items-end max-[600px]:items-start justify-between gap-[20px] mb-[30px]">
            <div>
              <p className="text-[10px] text-[#999] tracking-[1.5px] mb-[16px] first-letter:text-[#f32d27]">/ THE WORD ON THE STREET</p>
              <h2 className="text-[clamp(28px,3vw,42px)] max-[600px]:text-[30px] font-normal tracking-[-1.5px]">Good guitars. Better company.</h2>
            </div>

            <a href="#reviews" className="inline-flex items-center gap-[10px] text-[11px] text-[#f4f4f4] no-underline whitespace-nowrap hover:text-[#f32d27]">
              4.9 / 5 from 1,200+ reviews <ArrowRight size={14} className="text-[#f32d27]" />
            </a>
          </div>

          <div className="grid grid-cols-3 max-[900px]:grid-cols-1 gap-[18px]" id="reviews">
            {reviews.map((review) => (
              <article className="border border-[#292929] p-[24px] max-[600px]:p-[20px] min-w-0" key={review.name}>
                <div className="flex justify-between items-center">
                  <span className="text-[#f32d27] tracking-[2px] text-[14px]">★★★★★</span>
                  <ShieldCheck size={15} className="text-[#777]" />
                </div>

                <p className="text-[13px] leading-[1.8] text-[#ddd] my-[25px]">"{review.text}"</p>

                <div className="flex items-center gap-[12px]">
                  <span className="w-[34px] h-[34px] shrink-0 bg-[#222] rounded-full grid place-items-center text-[12px] text-[#aaa]">
                    {review.name.charAt(0)}
                  </span>

                  <div className="flex flex-col gap-[5px]">
                    <strong className="text-[11px]">{review.name}</strong>
                    <small className="text-[9px] text-[#777]">{review.role}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Guitar Journal */}
      <section className="py-[90px] px-[4.5%] max-[600px]:py-[60px] max-[600px]:px-[5%] w-full max-w-[1600px] mx-auto">
        <div className="flex max-[600px]:flex-col items-end max-[600px]:items-start justify-between gap-[20px] mb-[30px]">
          <div>
            <p className="text-[10px] text-[#999] tracking-[1.5px] mb-[16px] first-letter:text-[#f32d27]">
              / A LITTLE INSPIRATION GOES A LONG WAY
            </p>
            <h2 className="text-[clamp(28px,3vw,42px)] max-[600px]:text-[30px] font-normal tracking-[-1.5px]">Stay in tune.</h2>
          </div>

          <a href="#journal" className="inline-flex items-center gap-[10px] text-[11px] text-[#f4f4f4] no-underline whitespace-nowrap hover:text-[#f32d27]">
            Explore the journal <ArrowRight size={14} className="text-[#f32d27]" />
          </a>
        </div>

        <div className="grid grid-cols-3 max-[900px]:grid-cols-2 max-[600px]:grid-cols-1 gap-[24px] max-[600px]:gap-[30px] w-full" id="journal">
          {articles.map((article, idx) => (
            <article key={article.title}>
              <a href="#journal" className="block w-full h-[310px] max-[600px]:h-auto max-[600px]:aspect-video overflow-hidden bg-[#171717]">
                <img
                  src={article.image}
                  alt={article.title}
                  className={`w-full h-full block object-cover ${idx === 2 ? "object-[65%_center]" : "object-center"}`}
                />
              </a>

              <div className="flex justify-between gap-[12px] mt-[18px] mb-[12px]">
                <span className="text-[#f32d27] text-[9px] tracking-[1px]">{article.category}</span>
                <small className="text-[#777] text-[9px] whitespace-nowrap">5 MIN READ</small>
              </div>

              <a href="#journal" className="flex items-start justify-between gap-[15px] text-[#f4f4f4] no-underline">
                <h3 className="text-[16px] font-normal leading-[1.5]">{article.title}</h3>
                <ArrowRight size={16} className="text-[#f32d27] shrink-0" />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="bg-[#eeeae4] text-[#171717] py-[45px] px-[4.5%] max-[600px]:py-[40px] max-[600px]:px-[5%] flex max-[900px]:flex-col items-center max-[900px]:items-start justify-between gap-[40px]">
        <div>
          <h2 className="text-[30px] max-[600px]:text-[25px] font-normal tracking-[-1px]">Your inbox. With better tone.</h2>
          <p className="text-[#777] text-[11px] leading-[1.7] mt-[12px]">
            Fresh guitars, good reads, and exclusive offers.
            No noise. Just the good stuff.
          </p>
        </div>

        <form className="w-[42%] max-[900px]:w-full grid grid-cols-[minmax(0,1fr)_auto]" onSubmit={handleNewsletter}>
          <input
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            className="min-w-0 p-[15px] border border-[#ccc] bg-transparent text-[#111] text-[11px] outline-none"
          />

          <button type="submit" className="bg-[#f32d27] text-[#fff] border-0 px-[18px] max-[600px]:px-[12px] flex items-center gap-[12px] text-[11px] cursor-pointer">
            Stay in tune <ArrowRight size={15} />
          </button>

          <small className="col-span-full text-[#888] text-[9px] mt-[12px]">
            By subscribing, you agree to our Privacy Policy.
          </small>
        </form>
      </section>

      {/* Footer */}
      <footer className="pt-[55px] px-[4.5%] pb-[25px] bg-[#080808]" id="contact">
        <div className="grid grid-cols-[1.6fr_1fr_1fr_1fr] max-[900px]:grid-cols-2 gap-[50px] max-[900px]:gap-[35px] max-[600px]:gap-y-[35px] max-[600px]:gap-x-[20px] pb-[50px]">
          <div className="max-[600px]:col-span-full">
            <a href="/" className="flex items-center gap-[10px] mb-[20px] text-[#f4f4f4] no-underline">
              <span className="text-[#f32d27] text-[42px] font-extrabold tracking-[-5px] leading-none">
                R<span className="text-[17px] tracking-[-3px]">Ⅱ</span>
              </span>
              <strong className="text-[35px] tracking-[-2px]">RhyThm</strong>
            </a>

            <p className="text-[#888] text-[11px] leading-[1.8] max-w-[260px] mb-[20px]">
              For the first-timers. The late-night players.
              The ones who can't put it down. Find your
              perfect guitar at RhyThm.
            </p>

            <a href="mailto:hello@rhythm.music" className="block text-[11px] mb-[10px] text-[#f4f4f4] no-underline">
              hello@rhythm.music
            </a>

            <small className="text-[#777] text-[10px]">
              Talk guitars with us · Mon-Sat, 10am-7pm
            </small>

            
<div className="flex gap-[15px] mt-[20px]">
  <a href="#instagram" aria-label="Instagram" className="text-[#aaa] text-[12px] no-underline">
    IG
  </a>

  <a href="#youtube" aria-label="YouTube" className="text-[#aaa] text-[12px] no-underline">
    YT
  </a>

  <a href="#facebook" aria-label="Facebook" className="text-[#aaa] text-[12px] no-underline">
    FB
  </a>
</div>

          </div>

          <div className="flex flex-col gap-[15px]">
            <h4 className="text-[11px] font-semibold mb-[5px]">Shop guitars</h4>
            <a href="#categories" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Electric guitars</a>
            <a href="#categories" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Acoustic guitars</a>
            <a href="#categories" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Bass guitars</a>
            <a href="#products" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Best sellers</a>
            <a href="#products" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">New arrivals</a>
            <a href="#products" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Guitar accessories</a>
          </div>

          <div className="flex flex-col gap-[15px]">
            <h4 className="text-[11px] font-semibold mb-[5px]">We're here to help</h4>
            <a href="#contact" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Contact us</a>
            <a href="#shipping" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Shipping & delivery</a>
            <a href="#returns" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Returns & exchanges</a>
            <a href="#tracking" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Track your order</a>
            <a href="#warranty" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Warranty & repairs</a>
            <a href="#faq" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">FAQs</a>
          </div>

          <div className="flex flex-col gap-[15px]">
            <h4 className="text-[11px] font-semibold mb-[5px]">Inside RhyThm</h4>
            <a href="#story" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Our story</a>
            <a href="#stores" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Visit the store</a>
            <a href="#journal" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">The journal</a>
            <a href="#brands" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Our brands</a>
            <a href="#giftcards" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Gift cards</a>
            <a href="/admin-login" className="text-[#888] text-[10px] no-underline hover:text-[#f32d27]">Admin</a>
            

          </div>
        </div>

        <div className="border-t border-[#222] pt-[25px] flex max-[600px]:flex-col items-center max-[600px]:items-start justify-between gap-[20px]">
          <small className="text-[#666] text-[9px]">
            © 2026 RhyThm. All rights reserved. Made for guitar players.
          </small>

          <div className="flex gap-[20px] max-[600px]:flex-wrap">
            <a href="#privacy" className="text-[#666] text-[9px] no-underline hover:text-[#f32d27]">Privacy policy</a>
            <a href="#terms" className="text-[#666] text-[9px] no-underline hover:text-[#f32d27]">Terms of service</a>
          </div>

          <small className="text-[#666] text-[9px]">VISA · Mastercard · PayPal · UPI</small>
        </div>
      </footer>
    </div>
  );
}

export default Home;
