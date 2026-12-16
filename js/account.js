
"use strict";

/* KIKI 012THRIFTS — Customer Accounts
   Customer authentication, profile management,
   navigation and local-to-Supabase bag migration.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;
  const BAG_STORAGE_KEY = "kiki012_bag_v2";

  // Account elements
  const signInForm = document.getElementById("signInForm");
  const signUpForm = document.getElementById("signUpForm");
  const accountForms = document.getElementById("accountForms");
  const signedInPanel = document.getElementById("signedInPanel");
  const accountWelcome = document.getElementById("accountWelcome");
  const accountEmail = document.getElementById("accountEmail");
  const accountMessage = document.getElementById("accountMessage");

  // Header elements
  const headerSignIn = document.getElementById("headerSignIn");
  const headerSignUp = document.getElementById("headerSignUp");
  const headerMyAccount = document.getElementById("headerMyAccount");
  const headerSignOut = document.getElementById("headerSignOut");

  // Buttons and navigation
  const signOutButton = document.getElementById("signOutButton");
  const menuToggle = document.getElementById("menuToggle");
  const mainNavigation = document.getElementById("mainNavigation");

  const year = document.getElementById("currentYear");

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  function showMessage(message) {
    if (accountMessage) {
      accountMessage.textContent = message;
    }
  }

  // Read the existing browser bag without deleting anything.
  function loadLocalBag() {
    try {
      const saved = JSON.parse(
        localStorage.getItem(BAG_STORAGE_KEY) || "[]"
      );

      return Array.isArray(saved) ? [...new Set(
        saved.filter(id => typeof id === "string")
      )] : [];
    } catch (error) {
      console.error("Could not read the local bag:", error);
      return [];
    }
  }

  // Copy available local bag items into the signed-in customer's account.
  async function migrateLocalBag(user) {
    const localBag = loadLocalBag();

    if (!localBag.length) {
      return 0;
    }

    const { data: products, error: productError } = await client
      .from("products")
      .select("id")
      .in("id", localBag)
      .eq("status", "published")
      .gt("quantity_available", 0);

    if (productError) {
      throw productError;
    }

    const availableIds = (products || []).map(product => product.id);

    if (!availableIds.length) {
      return 0;
    }

    const bagRows = availableIds.map(productId => ({
      user_id: user.id,
      product_id: productId,
      quantity: 1
    }));

    const { error: bagError } = await client
      .from("customer_bag")
      .upsert(bagRows, {
        onConflict: "user_id,product_id",
        ignoreDuplicates: true
      });

    if (bagError) {
      throw bagError;
    }

    console.log(
      "Local bag migration completed. Available items checked:",
      availableIds.length
    );

    return availableIds.length;
  }

  // Mobile navigation menu
  if (menuToggle && mainNavigation) {
    menuToggle.addEventListener("click", () => {
      const isOpen = mainNavigation.classList.toggle("open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Close navigation menu" : "Open navigation menu"
      );

      menuToggle.textContent = isOpen ? "×" : "☰";
    });

    mainNavigation.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mainNavigation.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Open navigation menu");
        menuToggle.textContent = "☰";
      });
    });
  }

  // Header account links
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

      const accountPage = document.getElementById("accountPage");

      if (accountPage) {
        accountPage.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  if (!client) {
    showMessage(
      "The account service could not be loaded. Please refresh the page."
    );
    return;
  }

  // Show the correct account screen and header controls.
  function setAccountView(user) {
    if (user) {
      if (accountForms) accountForms.hidden = true;
      if (signedInPanel) signedInPanel.hidden = false;

      if (headerSignIn) headerSignIn.hidden = true;
      if (headerSignUp) headerSignUp.hidden = true;
      if (headerMyAccount) headerMyAccount.hidden = false;
      if (headerSignOut) headerSignOut.hidden = false;

      const name = user.user_metadata?.full_name || "Customer";

      if (accountWelcome) {
        accountWelcome.textContent = `Hello, ${name}!`;
      }

      if (accountEmail) {
        accountEmail.textContent = user.email || "";
      }
    } else {
      if (accountForms) accountForms.hidden = false;
      if (signedInPanel) signedInPanel.hidden = true;

      if (headerSignIn) headerSignIn.hidden = false;
      if (headerSignUp) headerSignUp.hidden = false;
      if (headerMyAccount) headerMyAccount.hidden = true;
      if (headerSignOut) headerSignOut.hidden = true;
    }
  }

  // Save customer details in the customer profile table.
  async function saveCustomerProfile(user, fallbackName = "") {
    const fullName =
      user.user_metadata?.full_name ||
      fallbackName ||
      user.email?.split("@")[0] ||
      "Customer";

    const phone = user.user_metadata?.phone || null;

    const { error } = await client
      .from("customer_profiles")
      .upsert(
        {
          user_id: user.id,
          full_name: fullName,
          phone: phone
        },
        { onConflict: "user_id" }
      );

    if (error) {
      console.error("Customer profile error:", error);
      throw error;
    }
  }

  // Sign out from either sign-out button.
  async function signOutCustomer() {
    showMessage("Signing out...");

    const { error } = await client.auth.signOut();

    if (error) {
      showMessage(error.message);
      return;
    }

    setAccountView(null);
    showMessage("You have signed out successfully.");
  }

  if (signOutButton) {
    signOutButton.addEventListener("click", signOutCustomer);
  }

  if (headerSignOut) {
    headerSignOut.addEventListener("click", signOutCustomer);
  }

  // Check whether a customer is already signed in.
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError) {
    showMessage("Unable to check your account. Please refresh.");
    return;
  }

  const existingUser = sessionData.session?.user || null;
  setAccountView(existingUser);

  if (existingUser) {
    try {
      await saveCustomerProfile(existingUser);
      const migratedCount = await migrateLocalBag(existingUser);

      if (migratedCount > 0) {
        showMessage(
          "Your account is ready. Your available bag items have been saved."
        );
      }
    } catch (error) {
      console.error("Account setup or bag migration error:", error);
      showMessage(
        "You're signed in, but we couldn't finish saving your bag. Please try again."
      );
    }
  }

  // Create a customer account.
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

      if (error) {
        showMessage(error.message);
        return;
      }

      if (data.session?.user) {
        try {
          await saveCustomerProfile(data.session.user, fullName);
          setAccountView(data.session.user);

          await migrateLocalBag(data.session.user);

          showMessage(
            "Your account has been created and your available bag items have been saved!"
          );
        } catch (setupError) {
          console.error("Account setup error:", setupError);
          showMessage(
            "Your account was created, but some information could not be saved. Please try again."
          );
        }
      } else {
        showMessage(
          "Account created! Please check your email and confirm your address. Then return here and sign in."
        );
      }

      signUpForm.reset();
    });
  }

  // Sign in an existing customer.
  if (signInForm) {
    signInForm.addEventListener("submit", async event => {
      event.preventDefault();
      showMessage("Signing you in...");

      const email =
        document.getElementById("signInEmail").value.trim();
      const password =
        document.getElementById("signInPassword").value;

      const { data, error } = await client.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        showMessage(error.message);
        return;
      }

      try {
        await saveCustomerProfile(data.user);
        setAccountView(data.user);

        await migrateLocalBag(data.user);

        showMessage(
          "Welcome back! You're signed in and your available bag items have been saved."
        );

        signInForm.reset();
      } catch (setupError) {
        console.error("Sign-in setup error:", setupError);
        setAccountView(data.user);
        showMessage(
          "You're signed in, but we couldn't finish saving your bag. Please try again."
        );
      }
    });
  }

  console.log("KIKI customer account page loaded.");
});
