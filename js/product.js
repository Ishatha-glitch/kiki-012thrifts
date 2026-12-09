
"use strict";

/*
  KIKI 012THRIFTS
  Product details page

  This is still a front-end preview.
  Product information is currently stored in this JavaScript file.
  The shopping bag is saved in the visitor's browser.
*/

// ========================================
// 1. PRODUCT INFORMATION
// ========================================

const products = {
  "1": {
    name: "Everyday Denim Jacket",
    category: "Outerwear",
    categoryKey: "outerwear",
    price: 1500,
    size: "M",
    condition: "Good — sample listing",
    description:
      "A versatile denim jacket that adds a timeless layer to casual outfits. Style it with your favourite jeans, trousers or everyday basics.",
    image:
      "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=600&q=80"
  },

  "2": {
    name: "Classic Graphic Tee",
    category: "Tops",
    categoryKey: "tops",
    price: 650,
    size: "L",
    condition: "Good — sample listing",
    description:
      "A relaxed graphic T-shirt for effortless everyday styling. Pair it with denim, cargos or shorts for a casual look.",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80"
  },

  "3": {
    name: "Relaxed Cargo Trousers",
    category: "Bottoms",
    categoryKey: "bottoms",
    price: 1200,
    size: "Waist 32",
    condition: "Good — sample listing",
    description:
      "Relaxed cargo-style trousers with a casual streetwear feel. A versatile piece for comfortable everyday outfits.",
    image:
      "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=80"
  },

  "4": {
    name: "Streetwear Hoodie",
    category: "Tops",
    categoryKey: "tops",
    price: 950,
    size: "M",
    condition: "Good — sample listing",
    description:
      "A comfortable hoodie for relaxed streetwear styling. Wear it on its own or layer it with your favourite jacket.",
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80"
  }
};

// ========================================
// 2. CONNECT JAVASCRIPT TO HTML
// ========================================

const detailImage = document.getElementById("detailImage");
const detailCategory = document.getElementById("detailCategory");
const detailName = document.getElementById("detailName");
const detailPrice = document.getElementById("detailPrice");
const detailCondition = document.getElementById("detailCondition");
const detailDescription = document.getElementById("detailDescription");
const detailSize = document.getElementById("detailSize");
const detailCategoryName = document.getElementById("detailCategoryName");
const detailAvailability = document.getElementById("detailAvailability");
const breadcrumbName = document.getElementById("breadcrumbName");

const detailAddButton = document.getElementById("detailAddButton");
const bagCount = document.getElementById("bagCount");
const currentYear = document.getElementById("currentYear");

// ========================================
// 3. READ THE PRODUCT ID FROM THE URL
// ========================================

// Example: product.html?id=1

const urlParameters = new URLSearchParams(window.location.search);

const productId = urlParameters.get("id");

// Find the product using the ID from the URL.
const selectedProduct = products[productId];

// ========================================
// 4. SHOPPING BAG STORAGE
// ========================================

const BAG_STORAGE_KEY = "kiki012_demo_bag_v1";

// Read the shopping bag saved in the browser.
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

// Load the existing shopping bag.
let bagItems = loadBag();

// Save changes to the browser.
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

// Update the shopping bag number in the header.
function updateBagCount() {

  if (bagCount) {

    const totalItems = Object.keys(bagItems).length;

    bagCount.textContent = String(totalItems);

  }

}

// ========================================
// 5. DISPLAY THE SELECTED PRODUCT
// ========================================

function displayProduct(product) {

  if (!product) {

    detailName.textContent = "Product not found";

    detailCategory.textContent = "KIKI 012THRIFTS";

    detailDescription.textContent =
      "We could not find this product. Please return to the shop and select another item.";

    detailAvailability.textContent = "Unavailable";

    if (detailAddButton) {
      detailAddButton.disabled = true;
      detailAddButton.textContent = "Product unavailable";
    }

    if (detailImage) {
      detailImage.hidden = true;
    }

    return;

  }

  // Display the product image.
  detailImage.src = product.image;
  detailImage.alt = product.name;

  // Display the product information.
  detailCategory.textContent = product.category.toUpperCase();

  detailName.textContent = product.name;

  detailPrice.textContent =
    "KSh " + product.price.toLocaleString("en-KE");

  detailCondition.textContent =
    "Condition: " + product.condition;

  detailDescription.textContent = product.description;

  detailSize.textContent = product.size;

  detailCategoryName.textContent = product.category;

  breadcrumbName.textContent = product.name;

  // Check whether this product is already in the bag.
  const alreadyAdded =
    Object.prototype.hasOwnProperty.call(bagItems, productId);

  if (alreadyAdded) {

    detailAvailability.textContent = "In your bag";

    detailAddButton.textContent = "In your bag ✓";

    detailAddButton.disabled = true;

  } else {

    detailAvailability.textContent = "Available";

    detailAddButton.textContent = "Add to bag";

    detailAddButton.disabled = false;

  }

}

// ========================================
// 6. ADD THE PRODUCT TO THE BAG
// ========================================

if (detailAddButton) {

  detailAddButton.addEventListener("click", function () {

    // Stop if the product does not exist.
    if (!selectedProduct) {
      return;
    }

    // Prevent adding the same one-off item twice.
    if (
      Object.prototype.hasOwnProperty.call(bagItems, productId)
    ) {
      detailAddButton.textContent = "In your bag ✓";
      detailAddButton.disabled = true;
      return;
    }

    // Add this product to the existing shopping bag.
    bagItems[productId] = true;

    // Save the updated bag.
    saveBag();

    // Refresh the bag number.
    updateBagCount();

    // Update the button and availability.
    detailAddButton.textContent = "Added to bag ✓";

    detailAddButton.disabled = true;

    detailAvailability.textContent = "In your bag";

  });

}

// ========================================
// 7. AUTOMATIC COPYRIGHT YEAR
// ========================================

if (currentYear) {

  currentYear.textContent = String(new Date().getFullYear());

}

// ========================================
// 8. START THE PRODUCT PAGE
// ========================================

displayProduct(selectedProduct);

updateBagCount();
