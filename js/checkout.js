
"use strict";

/*
  KIKI 012THRIFTS
  Front-end checkout preview.

  IMPORTANT:
  This version does not send orders or process payments.
  Customer form details are not saved in browser storage.
*/

// ========================================
// 1. PRODUCT INFORMATION
// ========================================

const checkoutProducts = {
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
// 2. CONNECT TO THE HTML
// ========================================

const checkoutForm = document.getElementById("checkoutForm");
const checkoutItems = document.getElementById("checkoutItems");

const checkoutItemCount = document.getElementById("checkoutItemCount");
const checkoutSubtotal = document.getElementById("checkoutSubtotal");
const checkoutTotal = document.getElementById("checkoutTotal");

const bagCount = document.getElementById("bagCount");
const currentYear = document.getElementById("currentYear");

const deliveryFields = document.getElementById("deliveryFields");
const pickupFields = document.getElementById("pickupFields");

const deliveryCounty = document.getElementById("deliveryCounty");
const deliveryTown = document.getElementById("deliveryTown");
const deliveryAddress = document.getElementById("deliveryAddress");
const pickupArea = document.getElementById("pickupArea");

const checkoutFeedback = document.getElementById("checkoutFeedback");

// ========================================
// 3. SHOPPING BAG
// ========================================

const BAG_STORAGE_KEY = "kiki012_demo_bag_v1";

function loadCheckoutBag() {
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
    console.warn("Could not read the shopping bag.", error);
    return {};
  }
}

const checkoutBag = loadCheckoutBag();

// ========================================
// 4. PRICE FORMATTING
// ========================================

function formatCheckoutPrice(amount) {
  return "KSh " + amount.toLocaleString("en-KE");
}

// ========================================
// 5. DISPLAY THE ORDER
// ========================================

function renderCheckoutSummary() {
  if (!checkoutItems) {
    return;
  }

  checkoutItems.replaceChildren();

  let itemCount = 0;
  let subtotal = 0;

  Object.keys(checkoutBag).forEach(function (productId) {
    const product = checkoutProducts[productId];

    if (!product || checkoutBag[productId] !== true) {
      return;
    }

    itemCount++;
    subtotal += product.price;

    const item = document.createElement("div");
    item.className = "summary-product";

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.name;

    const information = document.createElement("div");

    const name = document.createElement("h3");
    name.textContent = product.name;

    const details = document.createElement("p");
    details.textContent = product.category + " · Size " + product.size;

    information.appendChild(name);
    information.appendChild(details);

    const price = document.createElement("strong");
    price.textContent = formatCheckoutPrice(product.price);

    item.appendChild(image);
    item.appendChild(information);
    item.appendChild(price);

    checkoutItems.appendChild(item);
  });

  checkoutItemCount.textContent = String(itemCount);
  checkoutSubtotal.textContent = formatCheckoutPrice(subtotal);
  checkoutTotal.textContent = formatCheckoutPrice(subtotal);

  if (bagCount) {
    bagCount.textContent = String(itemCount);
  }

  return {
    itemCount: itemCount,
    subtotal: subtotal
  };
}

// ========================================
// 6. DELIVERY AND PICKUP OPTIONS
// ========================================

function updateFulfilmentFields() {
  const selectedOption = document.querySelector(
    'input[name="fulfilment"]:checked'
  );

  const fulfilment = selectedOption ? selectedOption.value : "";

  const isDelivery = fulfilment === "delivery";
  const isPickup = fulfilment === "pickup";

  deliveryFields.hidden = !isDelivery;
  pickupFields.hidden = !isPickup;

  deliveryCounty.required = isDelivery;
  deliveryTown.required = isDelivery;
  deliveryAddress.required = isDelivery;

  pickupArea.required = isPickup;
}

document.querySelectorAll('input[name="fulfilment"]').forEach(function (option) {
  option.addEventListener("change", updateFulfilmentFields);
});

// ========================================
// 7. CHECK THAT THE BAG IS NOT EMPTY
// ========================================

const orderSummary = renderCheckoutSummary();

if (!orderSummary || orderSummary.itemCount === 0) {
  checkoutForm.hidden = true;

  const message = document.createElement("div");
  message.className = "checkout-feedback";

  const heading = document.createElement("h3");
  heading.textContent = "Your bag is empty.";

  const paragraph = document.createElement("p");
  paragraph.textContent = "Add a product to your bag before checking out.";

  const link = document.createElement("a");
  link.href = "index.html#shop";
  link.className = "back-to-bag";
  link.textContent = "Explore the collection";

  message.appendChild(heading);
  message.appendChild(paragraph);
  message.appendChild(link);

  checkoutItems.parentElement.insertBefore(
    message,
    checkoutItems.nextSibling
  );

}

// ========================================
// 8. CHECKOUT FORM PREVIEW
// ========================================

if (checkoutForm) {
  checkoutForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!checkoutForm.checkValidity()) {
      checkoutForm.reportValidity();
      return;
    }

    const selectedFulfilment = document.querySelector(
      'input[name="fulfilment"]:checked'
    );

    const selectedPayment = document.querySelector(
      'input[name="paymentMethod"]:checked'
    );

    if (!selectedFulfilment || !selectedPayment) {
      return;
    }

    const customerName = document.getElementById("customerName").value.trim();

    const fulfilmentText =
      selectedFulfilment.value === "delivery"
        ? "Delivery to your address"
        : "Pickup";

    const paymentText =
      selectedPayment.value === "mpesa"
        ? "M-Pesa"
        : "Debit or credit card";

    checkoutFeedback.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Checkout preview complete";

    const message = document.createElement("p");
    message.textContent =
      "Thank you, " + customerName +
      ". Your selected delivery method is " + fulfilmentText +
      " and your preferred payment method is " + paymentText + ".";

    const notice = document.createElement("p");
    notice.textContent =
      "This is only a demonstration. Your order has NOT been submitted, " +
      "your personal details have NOT been saved, and no payment has been made. " +
      "We will connect the secure order and payment services in a later stage.";

    checkoutFeedback.appendChild(heading);
    checkoutFeedback.appendChild(message);
    checkoutFeedback.appendChild(notice);

    checkoutFeedback.hidden = false;

    checkoutFeedback.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  });
}

// ========================================
// 9. COPYRIGHT YEAR
// ========================================

if (currentYear) {
  currentYear.textContent = String(new Date().getFullYear());
}

// ========================================
// 10. INITIALISE CHECKOUT
// ========================================

updateFulfilmentFields();
