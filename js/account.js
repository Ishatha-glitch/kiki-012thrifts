
"use strict";

/* KIKI 012THRIFTS — Customer Accounts
   Customer authentication, profile management and navigation.
*/

document.addEventListener("DOMContentLoaded", async () => {
  const client = window.supabaseClient;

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

    mainNavigation.querySelectorAll("a").forEach((link) => {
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

    headerMyAccount.addEventListener("click", (event) => {
      event.preventDefault();

      const accountPage = document.getElementById("accountPage");

      if (accountPage) {
        accountPage.scrollIntoView({ behavior: "smooth" });
      }
    });
  }

  if (!client) {
    showMessage("The account service could not be loaded. Please refresh the page.");
    return;
  }

  // Show the correct account screen and header controls.
  function setAccountView(user) {
    if (user) {
      accountForms.hidden = true;
      signedInPanel.hidden = false;

      headerSignIn.hidden = true;
      headerSignUp.hidden = true;
      headerMyAccount.hidden = false;
      headerSignOut.hidden = false;

      const name = user.user_metadata?.full_name || "Customer";

      accountWelcome.textContent = `Hello, ${name}!`;
      accountEmail.textContent = user.email || "";
    } else {
      accountForms.hidden = false;
      signedInPanel.hidden = true;

      headerSignIn.hidden = false;
      headerSignUp.hidden = false;
      headerMyAccount.hidden = true;
      headerSignOut.hidden = true;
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

  // Sign out from either of the two sign-out buttons.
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
    } catch (error) {
      showMessage("You're signed in, but we couldn't update your profile. Please try again.");
    }
  }

  // Create a customer account.
  signUpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("Creating your account...");

    const fullName = document.getElementById("signUpName").value.trim();
    const phone = document.getElementById("signUpPhone").value.trim();
    const email = document.getElementById("signUpEmail").value.trim();
    const password = document.getElementById("signUpPassword").value;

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
        showMessage("Your account has been created successfully!");
      } catch (profileError) {
        showMessage("Your account was created, but your profile could not be saved. Please sign in again.");
      }
    } else {
      showMessage(
        "Account created! Please check your email and confirm your address. Then return here and sign in."
      );
    }

    signUpForm.reset();
  });

  // Sign in an existing customer.
  signInForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("Signing you in...");

    const email = document.getElementById("signInEmail").value.trim();
    const password = document.getElementById("signInPassword").value;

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
      showMessage("Welcome back! You're signed in.");
      signInForm.reset();
    } catch (profileError) {
      showMessage("You're signed in, but your profile could not be saved. Please contact us.");
    }
  });

  // Keep the page synchronized with authentication changes.
  client.auth.onAuthStateChange((event, session) => {
    setAccountView(session?.user || null);
  });

  console.log("KIKI customer account page loaded.");
});
