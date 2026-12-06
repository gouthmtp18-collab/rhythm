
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
import "../style/pagescss/home.css";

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
    <div className="rhythm-home">
      {/* Announcement */}
      <div className="announcement">
        GREAT GEAR. NO EXTRA MILES. FREE SHIPPING ON ORDERS ₹9,990+
        <ArrowRight size={12} />
      </div>

      
      {/* Hero */}
      <section className="hero">
        <div className="hero-image" />

        <div className="hero-content">
          <p className="eyebrow">/ FOR THE SOUND YOU HAVE IN MIND</p>

          <h1>
            Find your sound.
            <br />
            Make it yours.
          </h1>

          <p className="hero-description">
            Extraordinary guitars. Expert advice.
            Everything you need to find your sound
            and play with confidence.
          </p>

          <Link to="/products" className="primary-button">
            Explore guitars
            <ArrowRight size={16} />
          </Link>

          <div className="hero-pagination">
            <span className="pagination-active" />
            <span />
            <span />
            <small>01 / 03</small>
          </div>
        </div>

        <div className="hero-caption">
          <small>THE ELECTRIC COLLECTION</small>
          <p>Built to be played. Designed to inspire. ↗</p>
        </div>
      </section>

      {/* Benefits */}
      <section className="benefits">
        <div className="benefit">
          <Truck />
          <div>
            <strong>Free shipping over ₹9,990</strong>
            <small>Your next guitar, delivered.</small>
          </div>
        </div>

        <div className="benefit">
          <ShieldCheck />
          <div>
            <strong>Only the real thing</strong>
            <small>100% authentic guitars.</small>
          </div>
        </div>

        <div className="benefit">
          <RotateCcw />
          <div>
            <strong>30-day easy returns</strong>
            <small>Find your fit. Play with confidence.</small>
          </div>
        </div>

        <div className="benefit">
          <Headphones />
          <div>
            <strong>Players, here for you</strong>
            <small>Real advice from real guitarists.</small>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section categories-section" id="categories">
        <div className="section-heading">
          <div>
            <p className="eyebrow">/ YOUR NEXT CHAPTER STARTS HERE</p>
            <h2>Every way to play guitar.</h2>
          </div>

          <Link to="/products" className="text-link">
            Shop all guitars <ArrowRight size={14} />
          </Link>
        </div>

        <div className="category-grid">
          {categories.map((category) => (
            <Link
              to={`/products?category=${category.slug}`}
              className="category-card"
              key={category.title}
            >
              <div className="category-image">
                <img src={category.image} alt={category.title} />
              </div>

              <div className="category-info">
                <div>
                  <h3>{category.title}</h3>
                  <p>{category.subtitle}</p>
                </div>

                <ArrowRight size={17} />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Brands */}
      <section className="brand-section" id="brands">
        <p className="brand-caption">
          ICONIC GUITAR BRANDS. AUTHENTIC SOUND. AUTHORIZED DEALERS.
        </p>

        <div className="brand-list">
          <span className="brand-fender">Fender</span>
          <span className="brand-yamaha">YAMAHA</span>
          <span className="brand-gibson">Gibson</span>
          <span className="brand-taylor">Taylor</span>
          <span className="brand-kawai">Ibanez</span>
          <span className="brand-stentor">Cort</span>
        </div>
      </section>

      {/* Products */}
      <section className="section products-section" id="products">
        <div className="section-heading">
          <div>
            <p className="eyebrow">/ GOOD GEAR. GREAT POSSIBILITIES.</p>
            <h2>Better Price. Better Music.</h2>
          </div>

          <Link to="/products" className="text-link">
            Shop all guitars <ArrowRight size={14} />
          </Link>
        </div>

        <div className="product-tabs">
          {["Bestsellers", "New arrivals", "Staff picks", "Under ₹25,000"].map(
            (tab) => (
              <button
                key={tab}
                className={activeTab === tab ? "active" : ""}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            )
          )}
        </div>

        <div className="product-grid">
          {visibleProducts.map((product) => {
            const productKey = product._id || product.name;
            const formattedPrice = `₹${Number(product.price || 0).toLocaleString("en-IN")}`;
            const inStock = product.stock === undefined || Number(product.stock) > 0;

            return (
            <article className="product-card" key={productKey}>
              <div className="product-image">
                <img src={product.image} alt={product.name} />

                <span className="product-label">{product.label || "FEATURED"}</span>

                <button
                  className={`favorite-button ${
                    wishlist.includes(product.name) ? "favorite-active" : ""
                  }`}
                  aria-label="Add to wishlist"
                  onClick={() => toggleWishlist(product.name)}
                >
                  <Heart size={16} fill={wishlist.includes(product.name) ? "currentColor" : "none"} />
                </button>
              </div>

              <div className="product-details">
                <p className="product-brand">{product.brand || "RHYTHM"}</p>

                <h3>{product.name}</h3>

                <p className="product-description">
                  {product.description || product.category}
                </p>

                <div className="product-rating">
                  <span>★★★★★</span>
                  <small>{product.rating || 4.8}</small>
                </div>

                <div className="product-bottom">
                  <div>
                    <strong>{formattedPrice}</strong>
                    <small className="stock-status">
                      {inStock
                        ? "● In stock · Ready to ship"
                        : "● Out of stock"}
                    </small>
                  </div>

                  <button
                    className="add-button"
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
      <section className="reviews-section">
        <div className="section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">/ THE WORD ON THE STREET</p>
              <h2>Good guitars. Better company.</h2>
            </div>

            <a href="#reviews" className="text-link">
              4.9 / 5 from 1,200+ reviews <ArrowRight size={14} />
            </a>
          </div>

          <div className="review-grid" id="reviews">
            {reviews.map((review) => (
              <article className="review-card" key={review.name}>
                <div className="review-top">
                  <span className="review-stars">★★★★★</span>
                  <ShieldCheck size={15} />
                </div>

                <p className="review-text">"{review.text}"</p>

                <div className="review-author">
                  <span className="review-avatar">
                    {review.name.charAt(0)}
                  </span>

                  <div>
                    <strong>{review.name}</strong>
                    <small>{review.role}</small>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Guitar Journal */}
      <section className="section journal-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">
              / A LITTLE INSPIRATION GOES A LONG WAY
            </p>
            <h2>Stay in tune.</h2>
          </div>

          <a href="#journal" className="text-link">
            Explore the journal <ArrowRight size={14} />
          </a>
        </div>

        <div className="journal-grid" id="journal">
          {articles.map((article) => (
            <article className="journal-card" key={article.title}>
              <a href="#journal" className="journal-image">
                <img src={article.image} alt={article.title} />
              </a>

              <div className="journal-meta">
                <span>{article.category}</span>
                <small>5 MIN READ</small>
              </div>

              <a href="#journal" className="journal-title">
                <h3>{article.title}</h3>
                <ArrowRight size={16} />
              </a>
            </article>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="newsletter">
        <div>
          <h2>Your inbox. With better tone.</h2>
          <p>
            Fresh guitars, good reads, and exclusive offers.
            No noise. Just the good stuff.
          </p>
        </div>

        <form className="newsletter-form" onSubmit={handleNewsletter}>
          <input
            type="email"
            placeholder="Enter your email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <button type="submit">
            Stay in tune <ArrowRight size={15} />
          </button>

          <small>
            By subscribing, you agree to our Privacy Policy.
          </small>
        </form>
      </section>

      {/* Footer */}
      <footer className="rhythm-footer" id="contact">
        <div className="footer-main">
          <div className="footer-about">
            <a href="/" className="footer-logo">
              <span className="logo-symbol">
                R<span>Ⅱ</span>
              </span>
              <strong>RhyThm</strong>
            </a>

            <p>
              For the first-timers. The late-night players.
              The ones who can't put it down. Find your
              perfect guitar at RhyThm.
            </p>

            <a href="mailto:hello@rhythm.music">
              hello@rhythm.music
            </a>

            <small>
              Talk guitars with us · Mon-Sat, 10am-7pm
            </small>

            
<div className="social-links">
  <a href="#instagram" aria-label="Instagram">
    IG
  </a>

  <a href="#youtube" aria-label="YouTube">
    YT
  </a>

  <a href="#facebook" aria-label="Facebook">
    FB
  </a>
</div>

          </div>

          <div className="footer-column">
            <h4>Shop guitars</h4>
            <a href="#categories">Electric guitars</a>
            <a href="#categories">Acoustic guitars</a>
            <a href="#categories">Bass guitars</a>
            <a href="#products">Best sellers</a>
            <a href="#products">New arrivals</a>
            <a href="#products">Guitar accessories</a>
          </div>

          <div className="footer-column">
            <h4>We're here to help</h4>
            <a href="#contact">Contact us</a>
            <a href="#shipping">Shipping & delivery</a>
            <a href="#returns">Returns & exchanges</a>
            <a href="#tracking">Track your order</a>
            <a href="#warranty">Warranty & repairs</a>
            <a href="#faq">FAQs</a>
          </div>

          <div className="footer-column">
            <h4>Inside RhyThm</h4>
            <a href="#story">Our story</a>
            <a href="#stores">Visit the store</a>
            <a href="#journal">The journal</a>
            <a href="#brands">Our brands</a>
            <a href="#giftcards">Gift cards</a>
            <a href="/admin-login">Admin</a>
            

          </div>
        </div>

        <div className="footer-bottom">
          <small>
            © 2026 RhyThm. All rights reserved. Made for guitar players.
          </small>

          <div>
            <a href="#privacy">Privacy policy</a>
            <a href="#terms">Terms of service</a>
          </div>

          <small>VISA · Mastercard · PayPal · UPI</small>
        </div>
      </footer>
    </div>
  );
}

export default Home;
