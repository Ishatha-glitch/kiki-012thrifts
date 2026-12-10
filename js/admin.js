
"use strict";

/*
  KIKI 012THRIFTS
  ADMIN DASHBOARD

  Product drafts are stored locally in this browser.
  Product photos are stored in IndexedDB.
  Products are NOT yet published to the customer website.
*/

document.addEventListener("DOMContentLoaded", () => {

  // ========================================
  // 1. DASHBOARD NAVIGATION
  // ========================================

  const navLinks = document.querySelectorAll(".admin-nav a");
  const sections = document.querySelectorAll(
    ".admin-main .admin-section[id]"
  );

  function setActiveLink(sectionId) {
    navLinks.forEach((link) => {
      const active = link.getAttribute("href") === `#${sectionId}`;
      link.classList.toggle("active", active);

      if (active) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      setActiveLink(link.getAttribute("href").replace("#", ""));
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length) {
        setActiveLink(visible[0].target.id);
      }
    }, {
      rootMargin: "-15% 0px -65% 0px",
      threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
    });

    sections.forEach((section) => observer.observe(section));
  }

  function activateHashSection() {
    const id = window.location.hash.replace("#", "");
    setActiveLink(
      id && document.getElementById(id) ? id : "overview"
    );
  }

  activateHashSection();
  window.addEventListener("hashchange", activateHashSection);


  // ========================================
  // 2. PRODUCT DRAFT METADATA
  // ========================================

  const DRAFT_STORAGE_KEY = "kiki012_admin_product_drafts_v1";

  function loadDrafts() {
    try {
      const saved = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!saved) return [];

      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];

    } catch (error) {
      console.warn("Could not load product drafts.", error);
      return [];
    }
  }

  let productDrafts = loadDrafts();

  function saveDrafts() {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify(productDrafts)
      );
      return true;

    } catch (error) {
      console.error("Could not save product drafts.", error);
      return false;
    }
  }


  // ========================================
  // 3. IMAGE DATABASE (INDEXEDDB)
  // ========================================

  const DB_NAME = "kiki012_admin_database";
  const DB_VERSION = 1;
  const IMAGE_STORE = "productImages";

  function openImageDatabase() {
    return new Promise((resolve, reject) => {

      if (!("indexedDB" in window)) {
        reject(new Error("Your browser does not support local image storage."));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(IMAGE_STORE)) {
          database.createObjectStore(IMAGE_STORE);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);

    });
  }

  async function saveProductImage(productId, imageBlob) {
    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(IMAGE_STORE, "readwrite");

      transaction.objectStore(IMAGE_STORE).put(imageBlob, productId);

      transaction.oncomplete = () => {
        database.close();
        resolve(true);
      };

      transaction.onerror = () => {
        database.close();
        reject(transaction.error);
      };

      transaction.onabort = () => {
        database.close();
        reject(transaction.error || new Error("Image storage failed."));
      };
    });
  }

  async function getProductImage(productId) {
    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(IMAGE_STORE, "readonly");
      const request = transaction.objectStore(IMAGE_STORE).get(productId);

      request.onsuccess = () => {
        const image = request.result || null;
        database.close();
        resolve(image);
      };

      request.onerror = () => {
        database.close();
        reject(request.error);
      };
    });
  }

  async function deleteProductImage(productId) {
    const database = await openImageDatabase();

    return new Promise((resolve, reject) => {
      const transaction = database.transaction(IMAGE_STORE, "readwrite");

      transaction.objectStore(IMAGE_STORE).delete(productId);

      transaction.oncomplete = () => {
        database.close();
        resolve(true);
      };

      transaction.onerror = () => {
        database.close();
        reject(transaction.error);
      };
    });
  }


  // ========================================
  // 4. FIND PRODUCT MANAGEMENT SECTION
  // ========================================

  const productsSection = document.getElementById("products");

  if (!productsSection) {
    console.warn("Product management section was not found.");
    return;
  }

  const productPanel = productsSection.querySelector(".admin-panel");

  if (!productPanel) {
    console.warn("Product management panel was not found.");
    return;
  }

  productPanel.innerHTML = `
    <div class="panel-heading">
      <h3>Add a product</h3>
      <span>Local draft mode</span>
    </div>

    <div class="product-form-content">

      <div class="admin-notice product-notice">
        <strong>Draft mode — not published</strong>
        <p>
          Products and photos are saved only in this browser.
          They will not appear in the customer shop until we connect
          the shared database and publishing system.
        </p>
      </div>

      <form id="productDraftForm">

        <div class="product-form-grid">

          <div class="product-field">
            <label for="draftName">Product name *</label>
            <input type="text" id="draftName" name="name"
              placeholder="e.g. Vintage Denim Jacket"
              maxlength="100" required>
          </div>

          <div class="product-field">
            <label for="draftCategory">Category *</label>
            <select id="draftCategory" name="category" required>
              <option value="">Choose category</option>
              <option value="tops">Tops</option>
              <option value="bottoms">Bottoms</option>
              <option value="outerwear">Outerwear</option>
              <option value="accessories">Accessories</option>
              <option value="shoes">Shoes</option>
              <option value="dresses">Dresses</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div class="product-field">
            <label for="draftPrice">Selling price (KSh) *</label>
            <input type="number" id="draftPrice" name="price"
              min="1" step="1" placeholder="1500" required>
          </div>

          <div class="product-field">
            <label for="draftCost">Purchase cost (KSh)</label>
            <input type="number" id="draftCost" name="cost"
              min="0" step="1" placeholder="800">
          </div>

          <div class="product-field">
            <label for="draftSize">Size *</label>
            <input type="text" id="draftSize" name="size"
              maxlength="40"
              placeholder="e.g. M, XL, Waist 32, Free Size" required>
          </div>

          <div class="product-field">
            <label for="draftCondition">Condition *</label>
            <select id="draftCondition" name="condition" required>
              <option value="">Choose condition</option>
              <option value="New with tags">New with tags</option>
              <option value="New without tags">New without tags</option>
              <option value="Excellent">Excellent</option>
              <option value="Very good">Very good</option>
              <option value="Good">Good</option>
              <option value="Fair">Fair</option>
            </select>
          </div>

          <div class="product-field">
            <label for="draftQuantity">Quantity received *</label>
            <input type="number" id="draftQuantity" name="quantity"
              min="1" step="1" value="1" required>
          </div>

          <div class="product-field product-field-full">
            <label for="draftImage">Product photo *</label>

            <input
              type="file"
              id="draftImage"
              name="image"
              accept="image/jpeg,image/png,image/webp,image/gif"
              required
            >

            <small>
              Select a photo from your device. JPG, PNG, WEBP or GIF.
              Maximum original file size: 8 MB.
            </small>

            <div id="imagePreviewArea" class="image-preview-area" hidden>
              <img id="imagePreview" alt="Selected product preview">

              <div class="image-preview-actions">
                <span id="imageFileName"></span>
                <button type="button" id="removeImageButton">
                  Remove photo
                </button>
              </div>
            </div>
          </div>

          <div class="product-field product-field-full">
            <label for="draftDescription">Product description *</label>
            <textarea id="draftDescription" name="description"
              rows="4" maxlength="1000"
              placeholder="Describe the item, fit, style and any visible details..."
              required></textarea>
          </div>

        </div>

        <button type="submit" class="product-save-button" id="saveProductButton">
          Save product draft
        </button>

        <p id="productFormFeedback" role="status"
          aria-live="polite" class="product-feedback"></p>

      </form>
    </div>

    <div class="panel-heading">
      <h3>Saved product drafts</h3>
      <span id="draftCount">0 drafts</span>
    </div>

    <div id="productDraftList" class="product-draft-list">
      <p>No product drafts saved yet.</p>
    </div>
  `;


  // ========================================
  // 5. PRODUCT FORM STYLING
  // ========================================

  const productStyle = document.createElement("style");

  productStyle.textContent = `
    .product-form-content {
      padding: 22px;
    }

    .product-notice {
      margin: 0 0 22px;
    }

    .product-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 18px;
    }

    .product-field {
      display: flex;
      flex-direction: column;
      gap: 7px;
      min-width: 0;
    }

    .product-field-full {
      grid-column: 1 / -1;
    }

    .product-field label {
      font-size: 11px;
      font-weight: 700;
    }

    .product-field input,
    .product-field select,
    .product-field textarea {
      width: 100%;
      padding: 12px;
      border: 1px solid #dedbd1;
      border-radius: 3px;
      background: #fffefa;
      color: #20231f;
      font-size: 12px;
    }

    .product-field input:focus,
    .product-field select:focus,
    .product-field textarea:focus {
      outline: 2px solid #82952e;
      outline-offset: 1px;
    }

    .product-field small {
      color: #77796f;
      font-size: 10px;
    }

    .image-preview-area {
      margin-top: 12px;
      padding: 12px;
      border: 1px solid #dedbd1;
      background: #f5f2eb;
    }

    .image-preview-area[hidden] {
      display: none;
    }

    .image-preview-area img {
      display: block;
      width: 180px;
      height: 190px;
      max-width: 100%;
      object-fit: cover;
      background: #e9e5da;
    }

    .image-preview-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: 10px;
    }

    .image-preview-actions span {
      color: #77796f;
      font-size: 10px;
      overflow-wrap: anywhere;
    }

    #removeImageButton {
      padding: 7px 10px;
      border: 1px solid #b84b40;
      background: transparent;
      color: #b84b40;
      font-size: 10px;
      cursor: pointer;
    }

    .product-save-button {
      margin-top: 22px;
      padding: 13px 22px;
      border: none;
      background: #20231f;
      color: #fffefa;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .product-save-button:hover {
      background: #82952e;
    }

    .product-save-button:disabled {
      opacity: 0.6;
      cursor: wait;
    }

    .product-feedback {
      margin-top: 12px;
      font-size: 11px;
    }

    .product-draft-list {
      padding: 20px;
    }

    .draft-product {
      display: grid;
      grid-template-columns: 85px minmax(0, 1fr) auto;
      gap: 15px;
      align-items: center;
      padding: 15px 0;
      border-bottom: 1px solid #dedbd1;
    }

    .draft-product:last-child {
      border-bottom: none;
    }

    .draft-product img,
    .draft-image-placeholder {
      width: 85px;
      height: 95px;
      object-fit: cover;
      background: #f5f2eb;
    }

    .draft-image-placeholder {
      display: grid;
      place-items: center;
      padding: 5px;
      color: #77796f;
      font-size: 9px;
      text-align: center;
    }

    .draft-product h4 {
      margin-bottom: 5px;
      font-size: 12px;
    }

    .draft-product p {
      margin: 3px 0;
      color: #77796f;
      font-size: 10px;
    }

    .draft-delete-button {
      padding: 8px 11px;
      border: 1px solid #b84b40;
      background: transparent;
      color: #b84b40;
      font-size: 9px;
      cursor: pointer;
    }

    .draft-delete-button:hover {
      background: #f5e1dd;
    }

    @media (max-width: 600px) {
      .product-form-grid {
        grid-template-columns: 1fr;
      }

      .product-field-full {
        grid-column: auto;
      }

      .draft-product {
        grid-template-columns: 65px minmax(0, 1fr);
      }

      .draft-product img,
      .draft-image-placeholder {
        width: 65px;
        height: 80px;
      }

      .draft-delete-button {
        grid-column: 2;
        width: fit-content;
      }
    }
  `;

  document.head.appendChild(productStyle);


  // ========================================
  // 6. CONNECT FORM ELEMENTS
  // ========================================

  const productForm = document.getElementById("productDraftForm");
  const productDraftList = document.getElementById("productDraftList");
  const draftCount = document.getElementById("draftCount");
  const feedback = document.getElementById("productFormFeedback");
  const imageInput = document.getElementById("draftImage");
  const imagePreviewArea = document.getElementById("imagePreviewArea");
  const imagePreview = document.getElementById("imagePreview");
  const imageFileName = document.getElementById("imageFileName");
  const removeImageButton = document.getElementById("removeImageButton");
  const saveButton = document.getElementById("saveProductButton");

  let selectedImageBlob = null;
  let previewObjectUrl = null;
  const draftObjectUrls = new Map();

  function showFeedback(message, isError = false) {
    feedback.textContent = message;
    feedback.style.color = isError ? "#b84b40" : "#557b38";
  }

  function clearPreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    selectedImageBlob = null;
    imageInput.value = "";
    imagePreview.removeAttribute("src");
    imagePreviewArea.hidden = true;
    imageFileName.textContent = "";
  }

  function displayPreview(blob, fileName) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
    }

    previewObjectUrl = URL.createObjectURL(blob);
    imagePreview.src = previewObjectUrl;
    imageFileName.textContent = fileName;
    imagePreviewArea.hidden = false;
  }


  // ========================================
  // 7. COMPRESS SELECTED PHOTOS
  // ========================================

  function compressImage(file) {
    return new Promise((resolve, reject) => {

      const temporaryUrl = URL.createObjectURL(file);
      const image = new Image();

      image.onload = () => {
        URL.revokeObjectURL(temporaryUrl);

        const maxDimension = 1200;
        const scale = Math.min(
          1,
          maxDimension / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));

        const context = canvas.getContext("2d");

        if (!context) {
          reject(new Error("Could not process this photo."));
          return;
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          if (!blob) {
            reject(new Error("Photo compression failed."));
            return;
          }

          resolve(blob);

        }, "image/jpeg", 0.78);
      };

      image.onerror = () => {
        URL.revokeObjectURL(temporaryUrl);
        reject(new Error("This image could not be opened."));
      };

      image.src = temporaryUrl;
    });
  }


  // ========================================
  // 8. PHOTO SELECTION AND PREVIEW
  // ========================================

  imageInput.addEventListener("change", async () => {

    const file = imageInput.files[0];

    if (!file) {
      clearPreview();
      return;
    }

    if (!file.type.startsWith("image/")) {
      clearPreview();
      showFeedback("Please select an image file.", true);
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      clearPreview();
      showFeedback("This photo is too large. Choose a photo under 8 MB.", true);
      return;
    }

    try {
      selectedImageBlob = await compressImage(file);

      displayPreview(selectedImageBlob, file.name);

      showFeedback("Photo ready. You can now save your product draft.");

    } catch (error) {
      clearPreview();
      showFeedback(error.message, true);
    }
  });

  removeImageButton.addEventListener("click", () => {
    clearPreview();
    showFeedback("Photo removed. Select another photo before saving.");
  });


  // ========================================
  // 9. DISPLAY SAVED PRODUCT DRAFTS
  // ========================================

  async function renderDrafts() {

    productDraftList.innerHTML = "";

    draftCount.textContent =
      `${productDrafts.length} draft${productDrafts.length === 1 ? "" : "s"}`;

    if (productDrafts.length === 0) {
      const emptyMessage = document.createElement("p");

      emptyMessage.textContent =
        "No product drafts saved yet. Use the form above to create your first draft.";

      emptyMessage.style.color = "#77796f";
      emptyMessage.style.fontSize = "11px";

      productDraftList.appendChild(emptyMessage);
      return;
    }

    for (const product of productDrafts) {

      const card = document.createElement("article");
      card.className = "draft-product";

      const imageContainer = document.createElement("div");

      try {
        const imageBlob = await getProductImage(product.id);

        if (imageBlob) {
          const image = document.createElement("img");
          const objectUrl = URL.createObjectURL(imageBlob);

          draftObjectUrls.set(product.id, objectUrl);

          image.src = objectUrl;
          image.alt = product.name;
          image.loading = "lazy";

          imageContainer.appendChild(image);

        } else if (product.image) {
          // Support older drafts that used image URLs.
          const image = document.createElement("img");
          image.src = product.image;
          image.alt = product.name;
          image.loading = "lazy";

          image.addEventListener("error", () => {
            image.replaceWith(makePlaceholder());
          });

          imageContainer.appendChild(image);

        } else {
          imageContainer.appendChild(makePlaceholder());
        }

      } catch (error) {
        console.warn("Could not load product image.", error);
        imageContainer.appendChild(makePlaceholder());
      }

      function makePlaceholder() {
        const placeholder = document.createElement("div");
        placeholder.className = "draft-image-placeholder";
        placeholder.textContent = "No photo";
        return placeholder;
      }

      const details = document.createElement("div");

      const name = document.createElement("h4");
      name.textContent = product.name;

      const category = document.createElement("p");
      category.textContent = `Category: ${product.category}`;

      const price = document.createElement("p");
      price.textContent =
        `Selling price: KSh ${Number(product.price).toLocaleString("en-KE")}`;

      const stock = document.createElement("p");
      stock.textContent = `Quantity received: ${product.quantity}`;

      const status = document.createElement("p");
      status.textContent = "Status: Local draft — not published";

      details.append(name, category, price, stock, status);

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "draft-delete-button";
      deleteButton.textContent = "Delete draft";

      deleteButton.addEventListener("click", () => {
        deleteDraft(product.id);
      });

      card.append(imageContainer, details, deleteButton);
      productDraftList.appendChild(card);
    }
  }


  // ========================================
  // 10. SAVE A NEW PRODUCT DRAFT
  // ========================================

  productForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    if (!productForm.checkValidity()) {
      productForm.reportValidity();
      return;
    }

    if (!selectedImageBlob) {
      showFeedback("Please choose a product photo first.", true);
      imageInput.focus();
      return;
    }

    const formData = new FormData(productForm);

    const quantity = Number(formData.get("quantity"));
    const price = Number(formData.get("price"));
    const cost = Number(formData.get("cost") || 0);

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      !Number.isFinite(price) ||
      price < 1 ||
      !Number.isFinite(cost) ||
      cost < 0
    ) {
      showFeedback(
        "Check the price, purchase cost and quantity values.",
        true
      );
      return;
    }

    const newProduct = {
      id: `draft-${Date.now()}`,
      name: String(formData.get("name")).trim(),
      category: String(formData.get("category")),
      price,
      cost,
      size: String(formData.get("size")).trim(),
      condition: String(formData.get("condition")),
      quantity,
      description: String(formData.get("description")).trim(),
      image: "",
      imageName: imageInput.files[0]?.name || "Product photo",
      status: "draft",
      createdAt: new Date().toISOString()
    };

    saveButton.disabled = true;
    saveButton.textContent = "Saving product...";

    try {
      // Save the actual image file in IndexedDB.
      await saveProductImage(newProduct.id, selectedImageBlob);

      // Save the product details in local storage.
      productDrafts.unshift(newProduct);

      if (!saveDrafts()) {
        productDrafts.shift();
        await deleteProductImage(newProduct.id);

        throw new Error("Could not save the product details in this browser.");
      }

      productForm.reset();
      clearPreview();

      await renderDrafts();

      showFeedback(
        "Product draft and photo saved successfully in this browser. It has not been published."
      );

    } catch (error) {
      console.error("Product draft could not be saved.", error);
      showFeedback(error.message || "Could not save this product draft.", true);

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Save product draft";
    }
  });


  // ========================================
  // 11. DELETE A PRODUCT DRAFT
  // ========================================

  async function deleteDraft(productId) {

    const originalDrafts = [...productDrafts];

    productDrafts = productDrafts.filter(
      (product) => product.id !== productId
    );

    if (!saveDrafts()) {
      productDrafts = originalDrafts;
      alert("The draft could not be deleted. Please try again.");
      return;
    }

    try {
      await deleteProductImage(productId);
    } catch (error) {
      console.warn("Could not delete the stored product photo.", error);
    }

    if (draftObjectUrls.has(productId)) {
      URL.revokeObjectURL(draftObjectUrls.get(productId));
      draftObjectUrls.delete(productId);
    }

    await renderDrafts();
  }


  // ========================================
  // 12. INITIALISE PRODUCT MANAGEMENT
  // ========================================

  renderDrafts();

  console.log(
    "KIKI 012THRIFTS Admin Dashboard loaded. Local product photo uploads are enabled."
  );

});
