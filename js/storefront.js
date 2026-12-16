
"use strict";

/*
  KIKI 012THRIFTS
  Customer storefront — responsive navigation and Supabase catalogue.
*/

document.addEventListener("DOMContentLoaded", () => {
  const supabaseClient = window.supabaseClient;

  // PRODUCT ELEMENTS
  const productGrid = document.getElementById("productGrid");
  const shopMessage = document.getElementById("shopMessage");
  const searchInput = document.getElementById("productSearch");
  const categoryFilter = document.getElementById("categoryFilter");
  const currentYear = document.getElementById("currentYear");

  // BAG COUNTS
  const bagCounts = [
    document.getElementById("bagCount"),
    document.getElementById("mobileBagCount")
  ].filter(Boolean);

  // DESKTOP NAVIGATION
  const toolsToggle = document.getElementById("toolsToggle");
  const toolsMenu = document.getElementById("toolsMenu");

  // MOBILE NAVIGATION
  const menuToggle = document.getElementById("menuToggle");
  const mobileNav = document.getElementById("mobileNav");
  const closeMobileNav = document.getElementById("closeMobileNav");
  const navBackdrop = document.getElementById("navBackdrop");

  const BAG_STORAGE_KEY = "kiki012_bag_v2";
  
// GUEST ACCOUNT PROMPT
const accountPrompt = document.getElementById("accountPrompt");
const closeAccountPrompt = document.getElementById("closeAccountPrompt");
const continueShopping = document.getElementById("continueShopping");

function openAccountPrompt() {
  if (accountPrompt) {
    accountPrompt.hidden = false;
    document.body.style.overflow = "hidden";
  }
}

function closeAccountPromptWindow() {
  if (accountPrompt) {
    accountPrompt.hidden = true;
    document.body.style.overflow = "";
  }
}

if (closeAccountPrompt) {
  closeAccountPrompt.addEventListener("click", closeAccountPromptWindow);
}

if (continueShopping) {
  continueShopping.addEventListener("click", closeAccountPromptWindow);
}

if (accountPrompt) {
  accountPrompt.addEventListener("click", event => {
    if (event.target === accountPrompt) {
      closeAccountPromptWindow();
    }
  });
}
  let products = [];

  // PRICE FORMATTING
  function formatPrice(amount) {
    return "KSh " + Number(amount).toLocaleString("en-KE");
  }

  // BAG MANAGEMENT
  function loadBag() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(BAG_STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  function updateBagCount() {
    const count = String(loadBag().length);

    bagCounts.forEach(element => {
      element.textContent = count;
    });
  }

  // DESKTOP TOOLS MENU
  function openToolsMenu() {
    if (!toolsMenu || !toolsToggle) return;

    toolsMenu.hidden = false;
    toolsToggle.setAttribute("aria-expanded", "true");
  }

  function closeToolsMenu() {
    if (!toolsMenu || !toolsToggle) return;

    toolsMenu.hidden = true;
    toolsToggle.setAttribute("aria-expanded", "false");
  }

  if (toolsToggle && toolsMenu) {
    toolsToggle.addEventListener("click", event => {
      event.stopPropagation();

      if (toolsMenu.hidden) {
        openToolsMenu();
      } else {
        closeToolsMenu();
      }
    });

    toolsMenu.addEventListener("click", event => {
      if (event.target.closest("a")) {
        closeToolsMenu();
      }
    });

    document.addEventListener("click", event => {
      if (
        !toolsMenu.contains(event.target) &&
        !toolsToggle.contains(event.target)
      ) {
        closeToolsMenu();
      }
    });
  }

  // MOBILE SLIDING MENU
  function openMobileMenu() {
    if (!mobileNav || !menuToggle || !navBackdrop) return;

    mobileNav.classList.add("open");
    navBackdrop.hidden = false;

    requestAnimationFrame(() => {
      navBackdrop.classList.add("visible");
    });

    mobileNav.setAttribute("aria-hidden", "false");
    menuToggle.setAttribute("aria-expanded", "true");
    menuToggle.setAttribute("aria-label", "Close navigation menu");

    document.body.classList.add("nav-locked");
  }

  function closeMobileMenu() {
    if (!mobileNav || !menuToggle || !navBackdrop) return;

    mobileNav.classList.remove("open");
    navBackdrop.classList.remove("visible");

    mobileNav.setAttribute("aria-hidden", "true");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");

    document.body.classList.remove("nav-locked");

    window.setTimeout(() => {
      if (!mobileNav.classList.contains("open")) {
        navBackdrop.hidden = true;
      }
    }, 300);
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      if (mobileNav?.classList.contains("open")) {
        closeMobileMenu();
      } else {
        openMobileMenu();
      }
    });
  }

  if (closeMobileNav) {
    closeMobileNav.addEventListener("click", closeMobileMenu);
  }

  if (navBackdrop) {
    navBackdrop.addEventListener("click", closeMobileMenu);
  }

  if (mobileNav) {
    mobileNav.addEventListener("click", event => {
      if (event.target.closest("a")) {
        closeMobileMenu();
      }
    });
  }

  // CLOSE MENUS WITH ESCAPE
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeMobileMenu();
      closeToolsMenu();
    }
  });

  // PRODUCT IMAGES
  function getProductImage(product) {
    if (!product.image_path) {
      return "https://placehold.co/600x750/f5f2eb/20231f?text=KIKI+012";
    }

    const { data } = supabaseClient.storage
      .from("product-images")
      .getPublicUrl(product.image_path);

    return data.publicUrl;
  }

  // SHOP MESSAGE
  function showMessage(message) {
    if (shopMessage) {
      shopMessage.textContent = message;
      shopMessage.hidden = false;
    }
  }

  // ADD TO BAG
  function addToBag(productId) {
    const product = products.find(item => item.id === productId);

    if (!product) return;

    const bag = loadBag();

    if (bag.includes(productId)) {
      alert("This item is already in your bag.");
      return;
    }

    bag.push(productId);

    localStorage.setItem(
      BAG_STORAGE_KEY,
      JSON.stringify(bag)
    );

    updateBagCount();

    alert("Added to your bag!");
  }

  // CREATE PRODUCT CARD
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
    category.textContent = String(
      product.category || "Fashion"
    ).toUpperCase();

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

    button.addEventListener("click", () => {
      addToBag(product.id);
    });

    card.appendChild(link);
    card.appendChild(category);
    card.appendChild(nameLink);
    card.appendChild(details);
    card.appendChild(price);
    card.appendChild(button);

    return card;
  }

  // RENDER PRODUCTS
  function renderProducts() {
    if (!productGrid) return;

    const searchTerm = (
      searchInput?.value || ""
    ).trim().toLowerCase();

    const selectedCategory = (
      categoryFilter?.value || "all"
    ).toLowerCase();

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

  // LOAD PRODUCTS FROM SUPABASE
  async function loadProducts() {
    if (!supabaseClient) {
      showMessage("The shop could not connect. Please refresh the page.");
      console.error("KIKI Supabase client is unavailable.");
      return;
    }

    showMessage("Loading the latest collection...");

    const { data, error } = await supabaseClient
      .from("products")
      .select(
        "id, name, description, category, size, item_condition, selling_price, quantity_available, image_path, status"
      )
      .eq("status", "published")
      .gt("quantity_available", 0)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Could not load products:", error);

      showMessage(
        "We couldn't load the collection. Please refresh and try again."
      );

      return;
    }

    products = data || [];
    renderProducts();
  }

  // SEARCH AND FILTER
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

  // FOOTER YEAR
  if (currentYear) {
    currentYear.textContent = String(
      new Date().getFullYear()
    );
  }

  // INITIALISE
  updateBagCount();
  loadProducts();
});
