
import React from "react";

function ProductDiscovery({
  searchTerm,
  setSearchTerm,
  activeCategory,
  setActiveCategory,
  maxPrice,
  setMaxPrice,
  sortOrder,
  setSortOrder,
  productCount,
}) {
  const categories = [
    "All Products",
    "Electric",
    "Acoustic",
    "Bass",
    "Accessories",
  ];

  return (
    <section className="rhythm-discovery-section">
      {/* Search */}
      <div className="rhythm-discovery-search">
        <input
          type="text"
          placeholder="Search instruments..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        {searchTerm && (
          <button onClick={() => setSearchTerm("")}>
            Clear
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="rhythm-discovery-categories">
        {categories.map((category) => (
          <button
            key={category}
            className={
              activeCategory === category ? "active" : ""
            }
            onClick={() => setActiveCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      {/* Price and sorting */}
      <div className="rhythm-discovery-options">
        <div className="rhythm-discovery-price">
          <label>
            Maximum price: ₹{maxPrice.toLocaleString("en-IN")}
          </label>

          <input
            type="range"
            min="0"
            max="50000"
            step="500"
            value={maxPrice}
            onChange={(e) =>
              setMaxPrice(Number(e.target.value))
            }
          />
        </div>

        <select
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="default">Default sorting</option>
          <option value="low-to-high">
            Price: Low to High
          </option>
          <option value="high-to-low">
            Price: High to Low
          </option>
        </select>
      </div>

      {/* Result count */}
      <p className="rhythm-discovery-count">
        {productCount} products found
      </p>
    </section>
  );
}

export default ProductDiscovery;
