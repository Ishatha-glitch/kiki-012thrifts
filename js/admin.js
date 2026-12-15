
"use strict";

/* KIKI 012THRIFTS — Admin Dashboard
   Product drafts and photos remain local to this browser.
*/

document.addEventListener("DOMContentLoaded", async () => {
     // Supabase connection
  const client = window.supabaseClient;

  if (!client) {
    console.error("KIKI Supabase client is not available.");
    alert("Database connection unavailable. Please refresh the page.");
    return;
  }
   
  // Confirm the administrator is logged in.
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError || !sessionData.session) {
    alert("Your administrator session has expired. Please log in again.");
    window.location.href = "admin.html";
    return;
  }
   
  // 1. DASHBOARD NAVIGATION
  const navLinks = document.querySelectorAll(".admin-nav a");
  const sections = document.querySelectorAll(".admin-main .admin-section[id]");

  function setActiveLink(id) {
    navLinks.forEach(link => {
      const active = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("active", active);

      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  navLinks.forEach(link => {
    link.addEventListener("click", () => {
      setActiveLink(link.getAttribute("href").replace("#", ""));
    });
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible.length) setActiveLink(visible[0].target.id);
    }, {
      rootMargin: "-15% 0px -65% 0px",
      threshold: [0, 0.1, 0.25, 0.5, 0.75, 1]
    });

    sections.forEach(section => observer.observe(section));
  }

  function activateHashSection() {
    const id = location.hash.replace("#", "");
    setActiveLink(
      id && document.getElementById(id) ? id : "overview"
    );
  }

  activateHashSection();
  window.addEventListener("hashchange", activateHashSection);


  // 2. PRODUCT DRAFT STORAGE
  const STORAGE_KEY = "kiki012_admin_product_drafts_v1";

  function loadDrafts() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.error("Could not load drafts:", error);
      return [];
    }
  }

  let productDrafts = loadDrafts();

  function saveDrafts() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(productDrafts));
      return true;
    } catch (error) {
      console.error("Could not save drafts:", error);
      return false;
    }
  }


  // 3. PRODUCT PHOTO DATABASE
  const DB_NAME = "kiki012_admin_database";
  const STORE_NAME = "productImages";
  const DB_VERSION = 1;

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("Your browser does not support local photo storage."));
        return;
      }

      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function saveProductImage(id, blob) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).put(blob, id);

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };

      transaction.onabort = () => {
        db.close();
        reject(transaction.error || new Error("Photo could not be saved."));
      };
    });
  }

  async function getProductImage(id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).get(id);

      request.onsuccess = () => {
        const result = request.result || null;
        db.close();
        resolve(result);
      };

      request.onerror = () => {
        db.close();
        reject(request.error);
      };
    });
  }

  async function deleteProductImage(id) {
    const db = await openDatabase();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      transaction.objectStore(STORE_NAME).delete(id);

      transaction.oncomplete = () => {
        db.close();
        resolve();
      };

      transaction.onerror = () => {
        db.close();
        reject(transaction.error);
      };
    });
  }


  // 4. FIND PRODUCT SECTION
  const productsSection = document.getElementById("products");

  if (!productsSection) {
    console.warn("Products section was not found.");
    return;
  }

  const productPanel = productsSection.querySelector(".admin-panel");

  if (!productPanel) {
    console.warn("Product management panel was not found.");
    return;
  }


  // 5. PRODUCT FORM
  productPanel.innerHTML = `
    <div class="panel-heading">
      <h3 id="productFormHeading">Add a product</h3>
     <span>Local draft mode</span>
    </div>

    <div class="product-form-content">

      <div class="admin-notice product-notice">
        <strong>Draft mode — not published</strong>
        <p>
          Products and photos are saved in this browser only.
          They will not appear in the customer shop until we connect
          the shared database and publishing system.
        </p>
      </div>

      <form id="productDraftForm">

        <div class="product-form-grid">

          <div class="product-field">
            <label for="draftName">Product name *</label>
            <input type="text" id="draftName" name="name"
              maxlength="100" required
              placeholder="e.g. Vintage Denim Jacket">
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
              min="1" step="1" required placeholder="1500">
          </div>

          <div class="product-field">
            <label for="draftCost">Purchase cost (KSh)</label>
            <input type="number" id="draftCost" name="cost"
              min="0" step="1" placeholder="800">
          </div>

          <div class="product-field">
            <label for="draftSize">Size *</label>
            <input type="text" id="draftSize" name="size"
              maxlength="40" required
              placeholder="M, XL, Waist 32, Free Size">
          </div>

          <div class="product-field">
            <label for="draftCondition">Condition *</label>
            <select id="draftCondition" name="condition" required>
  <option value="">Choose condition</option>
  <option value="New">New</option>
  <option value="Second-hand">Second-hand</option>
</select>
          </div>

          <div class="product-field">
            <label for="draftQuantity">Quantity received *</label>
            <input type="number" id="draftQuantity" name="quantity"
              min="1" step="1" value="1" required>
          </div>

          <div class="product-field product-field-full">

            <label for="draftImage">Product photo</label>

            <div class="photo-upload-options">

              <label for="draftImage" class="photo-option-button">
                🖼️ Choose from device
              </label>

              <input
                type="file"
                id="draftImage"
                name="image"
                accept="image/*"
                hidden
              >

              <button
                type="button"
                id="takeProductPhoto"
                class="photo-option-button"
              >
                📸 Take a photo
              </button>

              <input
                type="file"
                id="draftCamera"
                accept="image/*"
                capture="environment"
                hidden
              >

            </div>

            <small>
              Take a new photograph or select one from your device.
              Maximum original size: 8 MB.
              When editing, you can keep the existing photo.
            </small>

            <div id="imagePreviewArea" class="image-preview-area" hidden>
              <img id="imagePreview" alt="Product photo preview">

              <div class="image-preview-actions">
                <span id="imageFileName"></span>
                <button type="button" id="removeImageButton">
                  Remove selected photo
                </button>
              </div>
            </div>

          </div>

          <div class="product-field product-field-full">
            <label for="draftDescription">Product description *</label>
            <textarea id="draftDescription" name="description"
              rows="4" maxlength="1000" required
              placeholder="Describe the item, fit, style and visible details..."></textarea>
          </div>

        </div>

        <div class="product-form-actions">
          <button type="submit" class="product-save-button" id="saveProductButton">
            Save product draft
          </button>

          <button type="button" class="product-cancel-button"
            id="cancelEditButton" hidden>
            Cancel editing
          </button>
        </div>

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


  // 6. FORM STYLES
  const style = document.createElement("style");

  style.textContent = `
    .photo-upload-options {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 8px;
    }

    .photo-option-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 13px 18px;
      border: 1px solid #82952e;
      background: #20231f;
      color: white;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .photo-option-button:hover {
      background: #82952e;
    }

    .product-form-content { padding: 22px; }
    .product-notice { margin: 0 0 22px; }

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

    .product-field-full { grid-column: 1 / -1; }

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

    .image-preview-area[hidden] { display: none; }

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

    .product-form-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin-top: 22px;
    }

    .product-save-button,
    .product-cancel-button {
      padding: 13px 22px;
      border: none;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }

    .product-save-button {
      background: #20231f;
      color: #fffefa;
    }

    .product-save-button:hover { background: #82952e; }

    .product-save-button:disabled {
      opacity: .6;
      cursor: wait;
    }

    .product-cancel-button {
      background: #e8e4d9;
      color: #20231f;
    }

    .product-feedback {
      margin-top: 12px;
      font-size: 11px;
    }

    .product-draft-list { padding: 20px; }

    .draft-product {
      display: grid;
      grid-template-columns: 85px minmax(0, 1fr) auto;
      gap: 15px;
      align-items: center;
      padding: 15px 0;
      border-bottom: 1px solid #dedbd1;
    }

    .draft-product:last-child { border-bottom: none; }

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

    .draft-product-actions {
      display: flex;
      flex-direction: column;
      gap: 7px;
    }

    .draft-edit-button,
    .draft-delete-button {
      padding: 8px 11px;
      background: transparent;
      font-size: 9px;
      cursor: pointer;
    }

    .draft-edit-button {
      border: 1px solid #82952e;
      color: #52651c;
    }

    .draft-delete-button {
      border: 1px solid #b84b40;
      color: #b84b40;
    }

    .draft-delete-button:hover { background: #f5e1dd; }
    .draft-edit-button:hover { background: #eef1df; }

    @media (max-width: 600px) {
      .product-form-grid { grid-template-columns: 1fr; }
      .product-field-full { grid-column: auto; }

      .draft-product {
        grid-template-columns: 65px minmax(0, 1fr);
      }

      .draft-product img,
      .draft-image-placeholder {
        width: 65px;
        height: 80px;
      }

      .draft-product-actions {
        grid-column: 2;
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `;

  document.head.appendChild(style);


  // 7. FORM ELEMENTS AND EDITING STATE
  const form = document.getElementById("productDraftForm");
  const list = document.getElementById("productDraftList");
  const count = document.getElementById("draftCount");
  const feedback = document.getElementById("productFormFeedback");
  const imageInput = document.getElementById("draftImage");
  const cameraInput = document.getElementById("draftCamera");
  const cameraButton = document.getElementById("takeProductPhoto");

  const previewArea = document.getElementById("imagePreviewArea");
  const previewImage = document.getElementById("imagePreview");
  const imageFileName = document.getElementById("imageFileName");
  const removeImageButton = document.getElementById("removeImageButton");
  const saveButton = document.getElementById("saveProductButton");
  const cancelButton = document.getElementById("cancelEditButton");
  const formHeading = document.getElementById("productFormHeading");

  let editingProductId = null;
  let selectedImageBlob = null;
  let selectedImageName = "";
  let previewObjectUrl = null;

  const draftObjectUrls = new Map();

  cameraButton.addEventListener("click", () => {
    cameraInput.click();
  });

  function showFeedback(message, error = false) {
    feedback.textContent = message;
    feedback.style.color = error ? "#b84b40" : "#557b38";
  }

  function clearPreview() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }

    selectedImageBlob = null;
    selectedImageName = "";
    imageInput.value = "";
    cameraInput.value = "";

    previewImage.removeAttribute("src");
    previewArea.hidden = true;
    imageFileName.textContent = "";
  }

  function displayPreview(blob, name) {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);

    previewObjectUrl = URL.createObjectURL(blob);
    previewImage.src = previewObjectUrl;
    imageFileName.textContent = name;
    previewArea.hidden = false;
  }


  // 8. PHOTO COMPRESSION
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

        canvas.toBlob(blob => {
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


  // 9. SELECT OR REPLACE PHOTO
  async function handlePhotoSelection(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      event.target.value = "";
      showFeedback("Please select a valid image.", true);
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      event.target.value = "";
      showFeedback("Choose a photo smaller than 8 MB.", true);
      return;
    }

    try {
      selectedImageBlob = await compressImage(file);
      selectedImageName = file.name || "Camera photo";
      displayPreview(selectedImageBlob, selectedImageName);
      showFeedback("Photo selected successfully.");
    } catch (error) {
      event.target.value = "";
      selectedImageBlob = null;
      selectedImageName = "";
      showFeedback(error.message, true);
    }
  }

  imageInput.addEventListener("change", handlePhotoSelection);
  cameraInput.addEventListener("change", handlePhotoSelection);

  removeImageButton.addEventListener("click", () => {
    clearPreview();
    showFeedback("Selected photo removed.");
  });


  // 10. RESET FORM AND EXIT EDIT MODE
  function resetProductForm() {
    form.reset();
    clearPreview();

    editingProductId = null;
    imageInput.required = false;

    formHeading.textContent = "Add a product";
    saveButton.textContent = "Save product draft";
    cancelButton.hidden = true;
  }

  cancelButton.addEventListener("click", () => {
    resetProductForm();
    showFeedback("Editing cancelled. No changes were saved.");
  });


  // 11. EDIT EXISTING PRODUCT
  async function editDraft(productId) {
    const product = productDrafts.find(item => item.id === productId);

    if (!product) {
      showFeedback("Product draft could not be found.", true);
      return;
    }

    resetProductForm();

    editingProductId = productId;
    imageInput.required = false;

    form.elements.name.value = product.name || "";
    form.elements.category.value = product.category || "";
    form.elements.price.value = product.price ?? "";
    form.elements.cost.value = product.cost ?? 0;
    form.elements.size.value = product.size || "";
    form.elements.condition.value = product.condition || "";
    form.elements.quantity.value = product.quantity ?? 1;
    form.elements.description.value = product.description || "";

    formHeading.textContent = "Edit product";
    saveButton.textContent = "Save changes";
    cancelButton.hidden = false;

    try {
      const existingImage = await getProductImage(productId);

      if (existingImage) {
        displayPreview(
          existingImage,
          product.imageName || "Existing product photo"
        );
      } else if (product.image) {
        previewImage.src = product.image;
        imageFileName.textContent = "Existing product photo";
        previewArea.hidden = false;
      }
    } catch (error) {
      console.warn("Could not load existing photo:", error);
    }

    showFeedback(`Editing "${product.name}". Make your changes below.`);
    productFormScroll();
  }

  function productFormScroll() {
    productPanel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    form.elements.name.focus({ preventScroll: true });
  }


  // 12. DISPLAY PRODUCT DRAFTS
  async function renderDrafts() {
    draftObjectUrls.forEach(url => URL.revokeObjectURL(url));
    draftObjectUrls.clear();

    list.innerHTML = "";

    count.textContent =
      `${productDrafts.length} draft${productDrafts.length === 1 ? "" : "s"}`;

    if (productDrafts.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "No product drafts saved yet.";
      empty.style.color = "#77796f";
      empty.style.fontSize = "11px";
      list.appendChild(empty);
      return;
    }

    for (const product of productDrafts) {
      const card = document.createElement("article");
      card.className = "draft-product";

      const imageContainer = document.createElement("div");

      function makePlaceholder() {
        const placeholder = document.createElement("div");
        placeholder.className = "draft-image-placeholder";
        placeholder.textContent = "No photo";
        return placeholder;
      }

      try {
        const blob = await getProductImage(product.id);

        if (blob) {
          const image = document.createElement("img");
          const url = URL.createObjectURL(blob);

          draftObjectUrls.set(product.id, url);
          image.src = url;
          image.alt = product.name || "Product photo";
          image.loading = "lazy";

          imageContainer.appendChild(image);
        } else if (product.image) {
          const image = document.createElement("img");
          image.src = product.image;
          image.alt = product.name || "Product photo";

          image.addEventListener("error", () => {
            image.replaceWith(makePlaceholder());
          });

          imageContainer.appendChild(image);
        } else {
          imageContainer.appendChild(makePlaceholder());
        }
      } catch (error) {
        console.warn("Could not load product photo:", error);
        imageContainer.appendChild(makePlaceholder());
      }

      const details = document.createElement("div");

      const name = document.createElement("h4");
      name.textContent = product.name || "Unnamed product";

      const category = document.createElement("p");
      category.textContent = `Category: ${product.category || "Not specified"}`;

      const price = document.createElement("p");
      price.textContent =
        `Selling price: KSh ${Number(product.price || 0).toLocaleString("en-KE")}`;

      const stock = document.createElement("p");
      stock.textContent = `Quantity received: ${product.quantity ?? 0}`;

      const status = document.createElement("p");
      status.textContent = product.supabaseId
  ? "Status: Transferred to database — saved as draft"
  : "Status: Local draft — not published";

      details.append(name, category, price, stock, status);

      const actions = document.createElement("div");
      actions.className = "draft-product-actions";

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "draft-edit-button";
      editButton.textContent = "Edit product";

      editButton.addEventListener("click", () => {
        editDraft(product.id);
      });

      const deleteButton = document.createElement("button");
      deleteButton.type = "button";
      deleteButton.className = "draft-delete-button";
      deleteButton.textContent = "Delete draft";

      deleteButton.addEventListener("click", () => {
        deleteDraft(product.id);
      });

      const transferButton = document.createElement("button");
transferButton.type = "button";
transferButton.className = "draft-edit-button";
transferButton.textContent = "Transfer to database";
       transferButton.disabled = Boolean(product.supabaseId);

transferButton.addEventListener("click", () => {
  transferDraftToSupabase(product.id);
});
transferButton.disabled = Boolean(product.supabaseId);

actions.append(editButton, transferButton, deleteButton);
      card.append(imageContainer, details, actions);
      list.appendChild(card);
    }
  }
   // TRANSFER LOCAL PRODUCT DRAFT TO SUPABASE
async function transferDraftToSupabase(productId) {
  const product = productDrafts.find(item => item.id === productId);

  if (!product || product.supabaseId) return;

  if (!confirm(`Transfer "${product.name}" to the database as a draft?`)) {
    return;
  }

  let insertedId = null;
  let uploadedPath = null;

  try {
    showFeedback(`Transferring "${product.name}"...`);

    const photo = await getProductImage(productId);

    if (!photo) {
      throw new Error("This product has no saved photo. Please add one first.");
    }

    // Create the database product record.
    const { data: newProduct, error: insertError } = await client
      .from("products")
      .insert({
        name: product.name,
        description: product.description,
        category: product.category,
        size: product.size,
        item_condition: product.condition,
        selling_price: product.price,
        purchase_cost: product.cost,
        quantity_received: product.quantity,
        quantity_available: product.quantity,
        status: "draft",
        created_by: sessionData.session.user.id
      })
      .select("id")
      .single();

    if (insertError) throw insertError;

    insertedId = newProduct.id;

    // Upload the product photo.
    const imagePath = `${insertedId}/product.jpg`;

    const { error: uploadError } = await client.storage
      .from("product-images")
      .upload(imagePath, photo, {
        contentType: "image/jpeg",
        upsert: false
      });

    if (uploadError) throw uploadError;

    uploadedPath = imagePath;

    // Link the uploaded photo to the database record.
    const { error: updateError } = await client
      .from("products")
      .update({ image_path: imagePath })
      .eq("id", insertedId);

    if (updateError) throw updateError;

    // Remember the database ID in the local draft.
    product.supabaseId = insertedId;
    product.supabaseImagePath = imagePath;

    if (!saveDrafts()) {
      throw new Error(
        "The database transfer succeeded, but the local transfer record could not be saved. Please contact us before trying again."
      );
    }

    await renderDrafts();

    showFeedback(
      `"${product.name}" was transferred successfully and saved as a database draft.`
    );

  } catch (error) {
    console.error("Product transfer failed:", error);

    // Clean up incomplete database records.
    if (uploadedPath) {
      await client.storage
        .from("product-images")
        .remove([uploadedPath]);
    }

    if (insertedId) {
      await client
        .from("products")
        .delete()
        .eq("id", insertedId);
    }

    showFeedback(
      error.message || "The product could not be transferred.",
      true
    );
  }
}


  // 13. SAVE NEW PRODUCT OR UPDATE EXISTING PRODUCT
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (!editingProductId && !selectedImageBlob) {
      showFeedback("Please choose a product photo first.", true);
      return;
    }

    const data = new FormData(form);

    const price = Number(data.get("price"));
    const cost = Number(data.get("cost") || 0);
    const quantity = Number(data.get("quantity"));

    if (
      !Number.isFinite(price) ||
      price < 1 ||
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isInteger(quantity) ||
      quantity < 1
    ) {
      showFeedback("Check the price, cost and quantity values.", true);
      return;
    }

    const productData = {
      name: String(data.get("name")).trim(),
      category: String(data.get("category")),
      price,
      cost,
      size: String(data.get("size")).trim(),
      condition: String(data.get("condition")),
      quantity,
      description: String(data.get("description")).trim()
    };

    const isEditing = Boolean(editingProductId);
    const existingProduct = isEditing
      ? productDrafts.find(item => item.id === editingProductId)
      : null;

    if (isEditing && !existingProduct) {
      showFeedback("The product being edited could not be found.", true);
      return;
    }

    const product = isEditing
      ? {
          ...existingProduct,
          ...productData,
          updatedAt: new Date().toISOString()
        }
      : {
          id: `draft-${Date.now()}`,
          ...productData,
          image: "",
          imageName: "",
          status: "draft",
          createdAt: new Date().toISOString()
        };

    saveButton.disabled = true;
    saveButton.textContent = isEditing ? "Updating..." : "Saving...";

    try {
      if (selectedImageBlob) {
        await saveProductImage(product.id, selectedImageBlob);
        product.imageName = selectedImageName || "Product photo";
      }

      if (isEditing) {
        const index = productDrafts.findIndex(
          item => item.id === editingProductId
        );

        productDrafts[index] = product;
      } else {
        productDrafts.unshift(product);
      }

      if (!saveDrafts()) {
        throw new Error(
          "Could not save the changes in this browser. Please try again."
        );
      }

      resetProductForm();
      await renderDrafts();

      showFeedback(
        isEditing
          ? "Product updated successfully. Your changes are saved in this browser."
          : "Product draft and photo saved successfully in this browser."
      );

    } catch (error) {
      console.error("Product save failed:", error);
      showFeedback(error.message || "Could not save the product.", true);

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = editingProductId
        ? "Save changes"
        : "Save product draft";
    }
  });


  // 14. DELETE PRODUCT DRAFT
  async function deleteDraft(productId) {
    const product = productDrafts.find(item => item.id === productId);

    if (!product) return;

    if (!confirm(`Delete "${product.name}" from your saved drafts?`)) {
      return;
    }

    const originalDrafts = [...productDrafts];

    productDrafts = productDrafts.filter(item => item.id !== productId);

    if (!saveDrafts()) {
      productDrafts = originalDrafts;
      alert("The draft could not be deleted. Please try again.");
      return;
    }

    try {
      await deleteProductImage(productId);
    } catch (error) {
      console.warn("Could not delete the stored photo:", error);
    }

    if (editingProductId === productId) {
      resetProductForm();
    }

    await renderDrafts();
    showFeedback("Product draft deleted.");
  }


  // 15. START DASHBOARD
  renderDrafts();

  console.log(
    "KIKI 012THRIFTS Admin Dashboard loaded. Product editing is enabled."
  );

});
