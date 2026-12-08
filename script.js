const summaryEl = document.getElementById("orderSummary");
const totalEl = document.getElementById("orderTotal");
const totalInput = document.getElementById("orderTotalInput");
const summaryInput = document.getElementById("orderItemsSummaryInput");
const cartItemsInput = document.getElementById("cartItemsInput");
const form = document.getElementById("orderForm");
const pickupDateInput = document.getElementById("pickupDate");

const cart = {};

// Weekends unavailable for ordering
const BLOCKED_DATES = [
    '2026-09-19', // September 19-20 weekend
    '2026-09-20',
    '2026-10-24', // October 24-25 weekend
    '2026-10-25',
    '2026-10-10',  // October 10-11 weekend
    '2026-10-11',
    '2026-12-12',  // December 12-13 weekend
    '2026-12-13',
];

function buildOrderSummaryText() {
  return Object.entries(cart)
    .map(([name, item]) => `${name} x${item.qty}`)
    .join(", ");
}

function renderCart() {
  let total = 0;
  summaryEl.innerHTML = "";

  Object.entries(cart).forEach(([name, item]) => {
    total += item.qty * item.price;

    const row = document.createElement("div");
    row.classList.add("cart-row");

    const itemName = document.createElement("span");

    itemName.innerHTML = `
  <strong>${name}</strong><br>
  <small>$${item.price.toFixed(2)} each</small>
`;

    const controls = document.createElement("div");
    controls.classList.add("cart-controls");

    const minusButton = document.createElement("button");
    minusButton.type = "button";
    minusButton.textContent = "-";
    minusButton.setAttribute("aria-label", `Remove one ${name}`);
    minusButton.addEventListener("click", () => changeQty(name, -1));

    const qtyText = document.createElement("span");
    qtyText.textContent = item.qty;

    const plusButton = document.createElement("button");
    plusButton.type = "button";
    plusButton.textContent = "+";
    plusButton.setAttribute("aria-label", `Add one ${name}`);
    plusButton.addEventListener("click", () => changeQty(name, 1));

    controls.append(minusButton, qtyText, plusButton);
    row.append(itemName, controls);
    summaryEl.appendChild(row);
  });

  if (Object.keys(cart).length === 0) {
    summaryEl.innerHTML = '<p class="empty-cart">No items selected yet.</p>';
  }

  const summaryText = buildOrderSummaryText();

  totalEl.textContent = `$${total.toFixed(2)}`;
  totalInput.value = total;
  summaryInput.value = summaryText;
  cartItemsInput.value = JSON.stringify(cart);
}

function changeQty(name, change) {
  if (!cart[name]) return;

  cart[name].qty += change;

  if (cart[name].qty <= 0) {
    delete cart[name];
  }

  renderCart();
}

document.querySelectorAll(".add-to-cart-btn").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".menu-item");
    const name = item.dataset.name;
    const price = Number(item.dataset.price);

    if (!cart[name]) {
      cart[name] = {
        qty: 0,
        price: price,
      };
    }

    cart[name].qty++;
    renderCart();
  });
});

renderCart();

flatpickr("#pickupDate", {
  dateFormat: "Y-m-d",
  altInput: true,
  altFormat: "l, F j, Y",
  minDate: new Date().fp_incr(1),
  maxDate: new Date().fp_incr(60),

  disable: [
    function (date) {
      const day = date.getDay();

      // Only allow Saturday and Sunday
      if (day !== 0 && day !== 6) {
        return true;
      }
      // Block specific weekends
      const dateString =
        date.getFullYear() +
        "-" +
        String(date.getMonth() + 1).padStart(2, "0") +
        "-" +
        String(date.getDate()).padStart(2, "0");
          
      if (BLOCKED_DATES.includes(dateString)) {
        return true;
      }

      // Use Pacific Time
      const nowPT = new Date(
        new Date().toLocaleString("en-US", {
          timeZone: "America/Los_Angeles",
        }),
      );

      const isAfterCutoff =
        (nowPT.getDay() === 4 &&
          (nowPT.getHours() > 20 ||
            (nowPT.getHours() === 20 && nowPT.getMinutes() >= 0))) ||
        nowPT.getDay() === 5 || // Friday
        nowPT.getDay() === 6 || // Saturday
        nowPT.getDay() === 0; // Sunday

      if (!isAfterCutoff) {
        return false;
      }

      const today = new Date(
        nowPT.getFullYear(),
        nowPT.getMonth(),
        nowPT.getDate(),
      );

      const thisSaturday = new Date(today);

      thisSaturday.setDate(today.getDate() + ((6 - today.getDay() + 7) % 7));

      const thisSunday = new Date(thisSaturday);

      thisSunday.setDate(thisSaturday.getDate() + 1);

      return (
        date.toDateString() === thisSaturday.toDateString() ||
        date.toDateString() === thisSunday.toDateString()
      );
    },
  ],
});

form.addEventListener("submit", function (e) {
  const cartItems = Object.keys(cart);

  if (!cartItems.length) {
    e.preventDefault();
    alert("Please add at least one item to your cart.");
    return;
  }

  if (!pickupDateInput.value) {
    e.preventDefault();
    alert("Please select a pickup date.");
    return;
  }

  const submitButton = form.querySelector(".submit-btn");

  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = "Processing Order...";
  }
});

document.querySelectorAll(".faq-question").forEach((question) => {
  question.addEventListener("click", () => {
    const item = question.parentElement;

    item.classList.toggle("active");
  });
});

const isAcceptingOrders = true;

if (!isAcceptingOrders) {
  form.style.opacity = "0.5";
  form.style.pointerEvents = "none";

  const banner = document.getElementById("announcementBanner");
  banner.textContent =
    "⚠️ We're currently not taking orders until further notice.";
}

const params = new URLSearchParams(window.location.search);
const error = params.get("error");
const errorMessageTop = document.getElementById("orderErrorMessageTop");
const errorMessageBottom = document.getElementById("orderErrorMessage");

function showOrderError(message, consoleMessage) {
  [errorMessageBottom, errorMessageTop].forEach((element) => {
    if (!element) return;

    element.textContent = message;
    element.classList.add("show");
  });

  form.classList.add("form-error");

  errorMessageTop?.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });

  console.error(consoleMessage);
}

// Display error messages based on the error query parameter
if (errorMessageTop || errorMessageBottom) {
  if (error === "didnotpost") {
    showOrderError(
      "Please complete all required fields before submitting your order.",
      "Order form submission was missing required information.",
    );
  }

  if (error === "invalidemail") {
    showOrderError(
      "Please enter a valid email address before submitting your order.",
      "Invalid email address submitted.",
    );
  }

  if (error === "invalidphone") {
    showOrderError(
      "Please enter a valid phone number before submitting your order.",
      "Invalid phone number submitted.",
    );
  }

  if (error === "invalidproduct") {
    showOrderError(
      "One or more selected products were invalid. Please try again.",
      "Invalid product submitted.",
    );
  }

  if (error === "invaliddate") {
    showOrderError(
      "Please select a valid weekend pickup date.",
      "Invalid pickup date.",
    );
  }

  if (error === "loaves") {
    showOrderError(
      "Sorry, we have reached the loaf limit for that pickup date. Please choose another pickup date or remove loaf items.",
      "Loaf inventory limit reached for selected pickup date.",
    );
  }

  if (error === "bagels") {
    showOrderError(
      "Sorry, we have reached the bagel limit for that pickup date. Please choose another pickup date or remove bagel items.",
      "Bagel inventory limit reached for selected pickup date.",
    );
  }

  if (error === "database") {
    showOrderError(
      "Something went wrong while saving your order. Please try again.",
      "Database error occurred while saving the order.",
    );
  }
}
