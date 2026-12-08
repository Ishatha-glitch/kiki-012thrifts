
"use strict";

/*
  KIKI 012THRIFTS
  Homepage functionality

  This is a front-end demonstration.
  The shopping bag is saved in the visitor's browser.
  No orders or customer requests are sent to a server yet.
*/

// ========================================
// 1. CONNECT JAVASCRIPT TO HTML ELEMENTS
// ========================================

const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");

const productGrid = document.getElementById("productGrid");
const productSearch = document.getElementById("productSearch");
const categoryFilter = document.getElementById("categoryFilter");

const bagCount = document.getElementById("bagCount");
const requestForm = document.getElementById("requestForm");
const currentYear = document.getElementById("currentYear");

// ========================================
// 2. MOBILE NAVIGATION
// ========================================

if (menuToggle && mainNav) {

  // Start with the navigation marked as closed.
  menuToggle.setAttribute("aria-expanded", "false");

  menuToggle.addEventListener("click", function () {

    // Add or remove the "open" class.
    const isOpen = mainNav.classList.toggle("open");

    // Update the accessibility information.
    menuToggle.setAttribute("aria-expanded", String(isOpen));

    // Change the menu symbol.
    menuToggle.textContent = isOpen ? "×" : "☰";

  });

  // Close the menu after a visitor selects a link.
  mainNav.addEventListener("click", function (event) {

    if (event.target.closest("a")) {

      mainNav.classList.remove("open");

      menuToggle.setAttribute("aria-expanded", "false");

      menuToggle.textContent = "☰";

    }

  });

}

// ========================================
// 3. PRODUCT SEARCH AND CATEGORY FILTER
// ========================================

function filterProducts() {

  // Get the visitor's search text.
  const searchText = productSearch
    ? productSearch.value.trim().toLowerCase()
    : "";

  // Get the selected category.
  const selectedCategory = categoryFilter
    ? categoryFilter.value
    : "all";

  // Find every product card in the product grid.
  const productCards = productGrid
    ? productGrid.querySelectorAll(".product-card")
    : [];

  let visibleProducts = 0;

  productCards.forEach(function (card) {

    // Read the category stored in the HTML.
    const productCategory = card.dataset.category;

    // Check whether the category matches.
    const matchesCategory =
      selectedCategory === "all" ||
      productCategory === selectedCategory;

    // Search the product's visible text.
    const productText = card.textContent.toLowerCase();

    const matchesSearch = productText.includes(searchText);

    // A card should appear only when both conditions match.
    const shouldDisplay = matchesCategory && matchesSearch;

    card.hidden = !shouldDisplay;

    if (shouldDisplay) {
      visibleProducts++;
    }

  });

  // Create a message for searches with no results.
  if (productGrid) {

    let emptyMessage = document.getElementById("emptyProductMessage");

    if (!emptyMessage) {

      emptyMessage = document.createElement("p");

      emptyMessage.id = "emptyProductMessage";
      emptyMessage.className = "preview-notice";
      emptyMessage.textContent =
        "No products found. Try another search or category.";

      emptyMessage.setAttribute("aria-live", "polite");

      productGrid.insertAdjacentElement("afterend", emptyMessage);

    }

    emptyMessage.hidden = visibleProducts !== 0;

  }

}

// Respond whenever the visitor types in the search field.
if (productSearch) {
  productSearch.addEventListener("input", filterProducts);
}

// Respond whenever the visitor selects another category.
if (categoryFilter) {
  categoryFilter.addEventListener("change", filterProducts);
}

// ========================================
// 4. CATEGORY IMAGE NAVIGATION
// ========================================

const categoryCards = document.querySelectorAll(".category-card");

categoryCards.forEach(function (card) {

  card.addEventListener("click", function () {

    if (!categoryFilter) {
      return;
    }

    const heading = card.querySelector("h3");

    if (!heading) {
      return;
    }

    // Convert the category heading into lowercase text.
    const selectedCategory = heading.textContent.trim().toLowerCase();

    // Select the matching category in the shop filter.
    if (
      ["tops", "outerwear", "bottoms", "accessories"]
        .includes(selectedCategory)
    ) {

      categoryFilter.value = selectedCategory;

      filterProducts();

    }

  });

});

// ========================================
// 5. DEMONSTRATION SHOPPING BAG
// ========================================

// This storage key identifies our demonstration bag.
const BAG_STORAGE_KEY = "kiki012_demo_bag_v1";

// Read previously saved products from the browser.
function loadBag() {

  try {

    const savedBag = localStorage.getItem(BAG_STORAGE_KEY);

    if (!savedBag) {
      return {};
    }

    const parsedBag = JSON.parse(savedBag);

    if (
      parsedBag === null ||
      typeof parsedBag !== "object" ||
      Array.isArray(parsedBag)
    ) {
      return {};
    }

    return parsedBag;

  } catch (error) {

    console.warn("Could not load the shopping bag.", error);

    return {};

  }

}

// Start with the saved shopping bag.
let bagItems = loadBag();

// Save the current bag in the visitor's browser.
function saveBag() {

  try {

    localStorage.setItem(
      BAG_STORAGE_KEY,
      JSON.stringify(bagItems)
    );

  } catch (error) {

    console.warn("Could not save the shopping bag.", error);

  }

}

// Update the number displayed in the website header.
function updateBagCount() {

  if (bagCount) {

    const totalItems = Object.keys(bagItems).length;

    bagCount.textContent = String(totalItems);

  }

}

// Update product buttons based on items already in the bag.
function updateBagButtons() {

  if (!productGrid) {
    return;
  }

  const buttons = productGrid.querySelectorAll(".add-to-bag");

  buttons.forEach(function (button) {

    const productId = button.dataset.productId;

    if (Object.prototype.hasOwnProperty.call(bagItems, productId)) {

      button.textContent = "In your bag ✓";
      button.disabled = true;
      button.classList.add("is-added");

    }

  });

}

// Respond when a visitor clicks "Add to bag".
if (productGrid) {

  productGrid.addEventListener("click", function (event) {

    const button = event.target.closest(".add-to-bag");

    if (!button) {
      return;
    }

    const productId = button.dataset.productId;

    if (!productId) {
      return;
    }

    // Thrift pieces are treated as one-off items in this preview.
    if (
      Object.prototype.hasOwnProperty.call(bagItems, productId)
    ) {

      button.textContent = "In your bag ✓";

      return;

    }

    // Add the product to the demonstration bag.
    bagItems[productId] = true;

    saveBag();

    updateBagCount();

    button.textContent = "Added to bag ✓";
    button.disabled = true;
    button.classList.add("is-added");

  });

}

// ========================================
// 6. CUSTOMER SUGGESTION FORM
// ========================================

if (requestForm) {

  requestForm.addEventListener("submit", function (event) {

    // Prevent the browser from refreshing the page.
    event.preventDefault();

    // Check that all required fields are completed.
    if (!requestForm.checkValidity()) {

      requestForm.reportValidity();

      return;

    }

    // Find the existing form information message.
    let feedback = requestForm.querySelector(".form-note");

    if (!feedback) {

      feedback = document.createElement("p");

      feedback.className = "form-note";

      requestForm.appendChild(feedback);

    }

    // Be transparent that this is only a preview.
    feedback.textContent =
      "Thank you! This is a preview. Your suggestion has NOT been sent or saved yet.";

  });

}

// ========================================
// 7. AUTOMATIC COPYRIGHT YEAR
// ========================================

if (currentYear) {

  currentYear.textContent = String(new Date().getFullYear());

}

// ========================================
// 8. INITIALISE THE HOMEPAGE
// ========================================

// Apply the default search and category settings.
filterProducts();

// Restore the shopping bag count.
updateBagCount();

// Show which products are already in the bag.
updateBagButtons();
