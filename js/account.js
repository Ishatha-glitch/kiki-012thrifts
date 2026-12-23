
"use strict";

/*
  KIKI 012THRIFTS — Customer Accounts

  Handles:
  - Permanent customer sign-in and registration
  - Anonymous guest sessions
  - Guest bag transfer to customer accounts
  - Customer profile management
  - Account navigation
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const BAG_STORAGE_KEY = "kiki012_bag_v2";

  // ACCOUNT ELEMENTS
  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  const accountForms = document.getElementById("accountForms");
  const signedInPanel = document.getElementById("signedInPanel");
  const accountWelcome = document.getElementById("accountWelcome");
  const accountEmail = document.getElementById("accountEmail");
  const accountMessage = document.getElementById("accountMessage");

  // HEADER ELEMENTS
  const headerSignIn = document.getElementById("headerSignIn");
  const headerSignUp = document.getElementById("headerSignUp");
  const headerMyAccount = document.getElementById("headerMyAccount");
  const headerSignOut = document.getElementById("headerSignOut");

  // BUTTONS AND NAVIGATION
  const signOutButton = document.getElementById("signOutButton");
  const menuToggle = document.getElementById("menuToggle");
  const mainNavigation = document.getElementById("mainNavigation");

  const year = document.getElementById("currentYear");

  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  if (!client) {
    showMessage(
      "The account service could not be loaded. Please refresh the page."
    );
    return;
  }

  function showMessage(message) {
    if (accountMessage) {
      accountMessage.textContent = message;
    }
  }

  // READ THE OLD BROWSER BAG
  function loadLocalBag() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(BAG_STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved)
        ? [...new Set(
            saved.filter(id => typeof id === "string")
          )]
        : [];

    } catch (error) {
      console.error("Could not read browser bag:", error);
      return [];
    }
  }

  // SAVE PRODUCT IDS TEMPORARILY FOR ACCOUNT TRANSFER
  function savePendingBag(productIds) {
    const existing = loadLocalBag();

    const combined = [
      ...new Set([
        ...existing,
        ...productIds.filter(id => typeof id === "string")
      ])
    ];

    try {
      localStorage.setItem(
        BAG_STORAGE_KEY,
        JSON.stringify(combined)
      );
    } catch (error) {
      console.error("Could not preserve bag items:", error);
      throw new Error(
        "We couldn't preserve your bag. Please try again."
      );
    }
  }

  // GET THE CURRENT AUTHENTICATED USER
  async function getCurrentUser() {
    const { data, error } = await client.auth.getUser();

    if (error) throw error;

    return data.user || null;
  }

  // READ THE CURRENT GUEST'S BAG BEFORE SIGNING IN
  async function readGuestBag(user) {
    if (!user || !user.is_anonymous) {
      return [];
    }

    const { data, count, error } = await client
      .from("customer_bag")
      .select("product_id, quantity", {
        count: "exact"
      })
      .eq("user_id", user.id);

    if (error) throw error;

    if (count !== null && count > (data || []).length) {
      throw new Error(
        "Your guest bag is too large to transfer safely. Please contact us."
      );
    }

    return (data || []).map(row => row.product_id);
  }

  // CHECK THAT PRODUCTS ARE STILL AVAILABLE
  async function getAvailableProductIds(productIds) {
    const uniqueIds = [...new Set(
      productIds.filter(id => typeof id === "string")
    )];

    if (!uniqueIds.length) return [];

    const { data, error } = await client
      .from("products")
      .select("id")
      .in("id", uniqueIds)
      .eq("status", "published")
      .gt("quantity_available", 0);

    if (error) throw error;

    return (data || []).map(product => product.id);
  }

  // MERGE ITEMS INTO THE PERMANENT CUSTOMER'S BAG
  async function mergeBagIntoAccount(user, productIds) {
    if (!user || user.is_anonymous) {
      throw new Error(
        "A permanent customer account is required to save this bag."
      );
    }

    const availableIds =
      await getAvailableProductIds(productIds);

    if (!availableIds.length) return 0;

    const rows = availableIds.map(productId => ({
      user_id: user.id,
      product_id: productId,
      quantity: 1
    }));

    const { error } = await client
      .from("customer_bag")
      .upsert(rows, {
        onConflict: "user_id,product_id",
        ignoreDuplicates: true
      });

    if (error) throw error;

    return availableIds.length;
  }

  // TRANSFER OLD BROWSER BAG INTO AN ACCOUNT
  async function migrateLocalBag(user) {
    const localBag = loadLocalBag();

    if (!localBag.length) return 0;

    const migratedCount =
      await mergeBagIntoAccount(user, localBag);

    // Only clear the old browser bag after successful transfer.
    localStorage.removeItem(BAG_STORAGE_KEY);

    return migratedCount;
  }

  // SAVE CUSTOMER PROFILE
  async function saveCustomerProfile(
    user,
    fallbackName = "",
    fallbackPhone = ""
  ) {
    if (!user || user.is_anonymous) return;

    const fullName =
      user.user_metadata?.full_name ||
      fallbackName ||
      user.email?.split("@")[0] ||
      "Customer";

    const phone =
      user.user_metadata?.phone ||
      fallbackPhone ||
      null;

    const { error } = await client
      .from("customer_profiles")
      .upsert(
        {
          user_id: user.id,
          full_name: fullName,
          phone: phone
        },
        {
          onConflict: "user_id"
        }
      );

    if (error) throw error;
  }

  // MOBILE NAVIGATION
  if (menuToggle && mainNavigation) {
    menuToggle.addEventListener("click", () => {
      const isOpen =
        mainNavigation.classList.toggle("open");

      menuToggle.setAttribute(
        "aria-expanded",
        String(isOpen)
      );

      menuToggle.setAttribute(
        "aria-label",
        isOpen
          ? "Close navigation menu"
          : "Open navigation menu"
      );

      menuToggle.textContent = isOpen ? "×" : "☰";
    });

    mainNavigation.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mainNavigation.classList.remove("open");

        menuToggle.setAttribute(
          "aria-expanded",
          "false"
        );

        menuToggle.setAttribute(
          "aria-label",
          "Open navigation menu"
        );

        menuToggle.textContent = "☰";
      });
    });
  }

  // HEADER LINKS
  if (headerSignIn) {
    headerSignIn.href = "account.html#signInForm";
  }

  if (headerSignUp) {
    headerSignUp.href = "account.html#signUpForm";
  }

  if (headerMyAccount) {
    headerMyAccount.href = "account.html#accountPage";

    headerMyAccount.addEventListener("click", event => {
      event.preventDefault();

      document.getElementById("accountPage")
        ?.scrollIntoView({ behavior: "smooth" });
    });
  }

  // DISPLAY THE CORRECT ACCOUNT VIEW
  function setAccountView(user) {
    const isPermanentCustomer =
      Boolean(user && !user.is_anonymous);

    if (isPermanentCustomer) {
      if (accountForms) accountForms.hidden = true;
      if (signedInPanel) signedInPanel.hidden = false;

      if (headerSignIn) headerSignIn.hidden = true;
      if (headerSignUp) headerSignUp.hidden = true;
      if (headerMyAccount) headerMyAccount.hidden = false;
      if (headerSignOut) headerSignOut.hidden = false;

      const name =
        user.user_metadata?.full_name || "Customer";

      if (accountWelcome) {
        accountWelcome.textContent = `Hello, ${name}!`;
      }

      if (accountEmail) {
        accountEmail.textContent = user.email || "";
      }

    } else {
      // Guests must see the normal sign-in and sign-up forms.
      if (accountForms) accountForms.hidden = false;
      if (signedInPanel) signedInPanel.hidden = true;

      if (headerSignIn) headerSignIn.hidden = false;
      if (headerSignUp) headerSignUp.hidden = false;
      if (headerMyAccount) headerMyAccount.hidden = true;
      if (headerSignOut) headerSignOut.hidden = true;
    }
  }

  // SIGN OUT
  async function signOutCustomer() {
    showMessage("Signing out...");

    const { error } = await client.auth.signOut();

    if (error) {
      showMessage(error.message);
      return;
    }

    setAccountView(null);

    showMessage(
      "You have signed out successfully. Your next visit will start as a guest."
    );
  }

  if (signOutButton) {
    signOutButton.addEventListener(
      "click",
      signOutCustomer
    );
  }

  if (headerSignOut) {
    headerSignOut.addEventListener(
      "click",
      signOutCustomer
    );
  }

  // CHECK EXISTING SESSION
  const {
    data: sessionData,
    error: sessionError
  } = await client.auth.getSession();

  if (sessionError) {
    showMessage(
      "Unable to check your account. Please refresh."
    );
    return;
  }

  const existingUser =
    sessionData.session?.user || null;

  setAccountView(existingUser);

  if (existingUser?.is_anonymous) {
    showMessage(
      "You're currently shopping as a guest. Sign in or create an account to save your finds permanently."
    );
  }

  if (existingUser && !existingUser.is_anonymous) {
    try {
      await saveCustomerProfile(existingUser);

      const migratedCount =
        await migrateLocalBag(existingUser);

      if (migratedCount > 0) {
        showMessage(
          "Your account is ready. Your available bag items have been saved."
        );
      }

    } catch (error) {
      console.error("Account setup error:", error);

      showMessage(
        "You're signed in, but we couldn't finish saving your bag. Please try again."
      );
    }
  }

  // CREATE A NEW CUSTOMER ACCOUNT
  if (signUpForm) {
    signUpForm.addEventListener("submit", async event => {
      event.preventDefault();

      showMessage("Creating your account...");

      const fullName =
        document.getElementById("signUpName").value.trim();

      const phone =
        document.getElementById("signUpPhone").value.trim();

      const email =
        document.getElementById("signUpEmail").value.trim();

      const password =
        document.getElementById("signUpPassword").value;

      try {
        // Preserve guest bag before account creation.
        const currentUser = await getCurrentUser();

        if (currentUser?.is_anonymous) {
          const guestBag =
            await readGuestBag(currentUser);

          savePendingBag(guestBag);
        }

        // Create the permanent account.
        const { data, error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              phone: phone
            },
            emailRedirectTo:
              "https://ishatha-glitch.github.io/kiki-012thrifts/account.html"
          }
        });

        if (error) throw error;

        if (data.session?.user) {
          const newUser = data.session.user;

          await saveCustomerProfile(
            newUser,
            fullName,
            phone
          );

          await migrateLocalBag(newUser);

          setAccountView(newUser);

          showMessage(
            "Your account has been created! Your available bag items have been saved."
          );

        } else {
          // Email confirmation is required.
          // The bag remains safely in browser storage.
          showMessage(
            "Your account registration has started. Please check your email and confirm your address. Then return here and sign in to transfer your saved bag."
          );
        }

        signUpForm.reset();

      } catch (error) {
        console.error("Account creation error:", error);

        showMessage(
          error.message ||
          "We couldn't create your account. Please try again."
        );
      }
    });
  }

  // SIGN IN TO AN EXISTING CUSTOMER ACCOUNT
  if (signInForm) {
    signInForm.addEventListener("submit", async event => {
      event.preventDefault();

      showMessage("Signing you in...");

      const email =
        document.getElementById("signInEmail").value.trim();

      const password =
        document.getElementById("signInPassword").value;

      try {
        // Read guest items BEFORE replacing the guest session.
        const currentUser = await getCurrentUser();

        let guestBag = [];

        if (currentUser?.is_anonymous) {
          guestBag = await readGuestBag(currentUser);
        }

        // Also preserve any older browser-stored items.
        const pendingBag = [
          ...new Set([
            ...guestBag,
            ...loadLocalBag()
          ])
        ];

        // Sign in to the permanent account.
        const { data, error } =
          await client.auth.signInWithPassword({
            email,
            password
          });

        if (error) throw error;

        if (!data.user || data.user.is_anonymous) {
          throw new Error(
            "We couldn't verify your customer account."
          );
        }

        // Transfer guest items into the permanent account.
        const migratedCount =
          await mergeBagIntoAccount(
            data.user,
            pendingBag
          );

        // Transfer any remaining browser-stored items.
        localStorage.removeItem(BAG_STORAGE_KEY);

        await saveCustomerProfile(data.user);

        setAccountView(data.user);

        showMessage(
          migratedCount > 0
            ? "Welcome back! Your guest bag has been saved to your account."
            : "Welcome back! You're now signed in."
        );

        signInForm.reset();

      } catch (error) {
        console.error("Sign-in error:", error);

        showMessage(
          error.message ||
          "We couldn't sign you in. Please check your details and try again."
        );
      }
    });
  }

  console.log("KIKI customer account page loaded.");
});
