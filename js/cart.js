
"use strict";

/*
  KIKI 012THRIFTS
  Shopping bag functionality

  This version uses browser localStorage.
  Checkout and payments will be connected later.
*/

// ========================================
// 1. PRODUCT INFORMATION
// ========================================

const products = {
  "1": {
    name: "Everyday Denim Jacket",
    category: "Outerwear",
    size: "M",
    price: 1500,
    image: "https://images.unsplash.com/photo-1543076447-215ad9ba6923?auto=format&fit=crop&w=600&q=80"
  },

  "2": {
    name: "Classic Graphic Tee",
    category: "Tops",
    size: "L",
    price: 650,
    image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=80"
  },

  "3": {
    name: "Relaxed Cargo Trousers",
    category: "Bottoms",
    size: "Waist 32",
    price: 1200,
    image: "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=80"
  },

  "4": {
    name: "Streetwear Hoodie",
    category: "Tops",
    size: "M",
    price: 950,
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=80"
  }
};

// ========================================
// 2. CONNECT TO HTML
// ========================================

const cartItemsContainer = document.getElementById("cartItems");
const emptyCartMessage = document.getElementById("emptyCart");
const cartSummary = document.getElementById("cartSummary");

const cartItemCount = document.getElementById("cartItemCount");
const cartTotal = document.getElementById("cartTotal");

const bagCount = document.getElementById("bagCount");
const currentYear = document.getElementById("currentYear");

// ========================================
// 3. SHOPPING BAG STORAGE
// ========================================

const BAG_STORAGE_KEY = "kiki012_demo_bag_v1";

// Read the saved shopping bag.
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

// Load saved products.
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

// ========================================
// 4. UPDATE BAG COUNT
// ========================================

function updateBagCount() {

  const totalItems = Object.keys(bagItems).filter(function (id) {
    return (
      Object.prototype.hasOwnProperty.call(products, id) &&
      bagItems[id] === true
    );
  }).length;

  if (bagCount) {
    bagCount.textContent = String(totalItems);
  }

}

// ========================================
// 5. FORMAT PRICES
// ========================================

function formatPrice(amount) {

  return "KSh " + amount.toLocaleString("en-KE");

}

// ========================================
// 6. CREATE A PRODUCT CARD
// ========================================

function createCartItem(productId, product) {

  // Create the main product container.
  const item = document.createElement("article");

  item.className = "cart-item";

  // Create the product image.
  const image = document.createElement("img");

  image.src = product.image;
  image.alt = product.name;

  // Create the product information area.
  const information = document.createElement("div");

  information.className = "cart-item-info";

  const name = document.createElement("h2");

  name.textContent = product.name;

  const category = document.createElement("p");

  category.textContent = product.category;

  const size = document.createElement("p");

  size.textContent = "Size: " + product.size;

  const price = document.createElement("p");

  price.className = "cart-item-price";
  price.textContent = formatPrice(product.price);

  // Create the remove button.
  const removeButton = document.createElement("button");

  removeButton.type = "button";
  removeButton.className = "remove-item";
  removeButton.textContent = "Remove";

  removeButton.addEventListener("click", function () {

    removeProduct(productId);

  });

  // Put information together.
  information.appendChild(name);
  information.appendChild(category);
  information.appendChild(size);
  information.appendChild(price);
  information.appendChild(removeButton);

  // Put the image and information inside the product container.
  item.appendChild(image);
  item.appendChild(information);

  return item;

}

// ========================================
// 7. REMOVE A PRODUCT
// ========================================

function removeProduct(productId) {

  // Delete the selected product from the bag.
  delete bagItems[productId];

  // Save the updated bag.
  saveBag();

  // Refresh the page display.
  renderCart();

}

// ========================================
// 8. DISPLAY THE SHOPPING BAG
// ========================================

function renderCart() {

  if (!cartItemsContainer) {
    return;
  }

  // Clear the previous display.
  cartItemsContainer.replaceChildren();

  let totalPrice = 0;
  let totalItems = 0;

  // Go through every product in the bag.
  Object.keys(bagItems).forEach(function (productId) {

    const product = products[productId];

    // Ignore unknown or invalid product entries.
    if (!product || bagItems[productId] !== true) {
      return;
    }

    // Create and display the product.
    const productCard = createCartItem(productId, product);

    cartItemsContainer.appendChild(productCard);

    // Calculate the total.
    totalPrice += product.price;

    totalItems++;

  });

  // Update the bag number.
  updateBagCount();

  // Display the empty message when there are no products.
  if (totalItems === 0) {

    emptyCartMessage.hidden = false;
    cartSummary.hidden = true;

    return;

  }

  // Display the order summary.
  emptyCartMessage.hidden = true;
  cartSummary.hidden = false;

  cartItemCount.textContent = String(totalItems);

  cartTotal.textContent = formatPrice(totalPrice);

}

// ========================================
// 9. COPYRIGHT YEAR
// ========================================

if (currentYear) {

  currentYear.textContent = String(new Date().getFullYear());

}

// ========================================
// 10. START THE CART PAGE
// ========================================

renderCart();
