
"use strict";

/*
  KIKI 012THRIFTS
  Customer storefront — Supabase product catalogue.
*/

document.addEventListener("DOMContentLoaded", () => {
  const supabaseClient = window.supabaseClient;

  const productGrid = document.getElementById("productGrid");
  const shopMessage = document.getElementById("shopMessage");
  const searchInput = document.getElementById("productSearch");
  const categoryFilter = document.getElementById("categoryFilter");
  const bagCount = document.getElementById("bagCount");
  const currentYear = document.getElementById("currentYear");
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  const BAG_STORAGE_KEY = "kiki012_bag_v2";

  let products = [];

  function formatPrice(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
  }

  function loadBag() {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_STORAGE_KEY) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function updateBagCount() {
    if (bagCount) {
      bagCount.textContent = String(loadBag().length);
    }
  }

  function getProductImage(product) {
    if (!product.image_path) {
      return "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    }

    const { data } = supabaseClient.storage
      .from("product-images")
      .getPublicUrl(product.image_path);

    return data.publicUrl;
  }

  function showMessage(message) {
    if (shopMessage) {
      shopMessage.textContent = message;
      shopMessage.hidden = false;
    }
  }

  function addToBag(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    const bag = loadBag();

    if (bag.includes(productId)) {
      alert("This item is already in your bag.");
      return;
    }

    bag.push(productId);

    localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bag));

    updateBagCount();

    alert("Added to your bag!");
  }

  function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";

    const link = document.createElement("a");
    link.href = "product.html?id=" + encodeURIComponent(product.id);
    link.className = "product-detail-link";

    const image = document.createElement("img");
    image.src = getProductImage(product);
    image.alt = product.name;
    image.loading = "lazy";
    image.onerror = () => {
      image.src = "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    };

    link.appendChild(image);

    const category = document.createElement("p");
    category.textContent = String(product.category || "Fashion").toUpperCase();

    const nameLink = document.createElement("a");
    nameLink.href = link.href;
    nameLink.className = "product-detail-link";

    const name = document.createElement("h3");
    name.textContent = product.name;

    nameLink.appendChild(name);

    const details = document.createElement("p");
    details.textContent =
      "Size " + (product.size || "Not specified") +
      " · " + (product.item_condition || "Pre-loved");

    const price = document.createElement("strong");
    price.textContent = formatPrice(product.selling_price);

    const button = document.createElement("button");
    button.className = "add-to-bag";
    button.type = "button";
    button.textContent = "Add to bag";
    button.addEventListener("click", () => addToBag(product.id));

    card.appendChild(link);
    card.appendChild(category);
    card.appendChild(nameLink);
    card.appendChild(details);
    card.appendChild(price);
    card.appendChild(button);

    return card;
  }

  function renderProducts() {
    if (!productGrid) return;

    const searchTerm = (searchInput?.value || "").trim().toLowerCase();
    const selectedCategory = (categoryFilter?.value || "all").toLowerCase();

    const filteredProducts = products.filter(product => {
      const matchesSearch =
        String(product.name || "").toLowerCase().includes(searchTerm) ||
        String(product.description || "").toLowerCase().includes(searchTerm) ||
        String(product.category || "").toLowerCase().includes(searchTerm);

      const matchesCategory =
        selectedCategory === "all" ||
        String(product.category || "").toLowerCase() === selectedCategory;

      return matchesSearch && matchesCategory;
    });

    productGrid.replaceChildren();

    if (filteredProducts.length === 0) {
      showMessage(
        products.length === 0
          ? "Our collection is being updated. Please check back soon."
          : "No products match your search. Try another search or category."
      );
      return;
    }

    filteredProducts.forEach(product => {
      productGrid.appendChild(createProductCard(product));
    });

    if (shopMessage) {
      shopMessage.hidden = true;
    }
  }

  async function loadProducts() {
    if (!supabaseClient) {
      showMessage("The shop could not connect. Please refresh the page.");
      console.error("KIKI Supabase client is unavailable.");
      return;
    }

    showMessage("Loading the latest collection...");

    const { data, error } = await supabaseClient
      .from("products")
      .select("id, name, description, category, size, item_condition, selling_price, quantity_available, image_path, status")
      .eq("status", "published")
      .gt("quantity_available", 0)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load products:", error);
      showMessage("We couldn't load the collection. Please refresh and try again.");
      return;
    }

    products = data || [];
    renderProducts();
  }

  if (searchInput) {
    searchInput.addEventListener("input", renderProducts);
  }

  if (categoryFilter) {
    categoryFilter.addEventListener("change", renderProducts);
  }

  document.querySelectorAll("[data-category-link]").forEach(link => {
    link.addEventListener("click", () => {
      if (categoryFilter) {
        categoryFilter.value = link.dataset.categoryLink;
        renderProducts();
      }
    });
  });

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      mainNav.classList.toggle("nav-open");
    });
  }

  if (currentYear) {
    currentYear.textContent = String(new Date().getFullYear());
  }

  updateBagCount();
  loadProducts();
});
