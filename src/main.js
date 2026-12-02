import {
  PAYMENT_GATEWAY_TOKEN,
  CURRENCY,
  MIN_AMOUNT,
  AMOUNT_PRESETS,
  MAX_MESSAGE_LENGTH,
  STREAMER,
} from "./config.js";

// DOM elements
const agreementOverlay = document.getElementById("agreementOverlay");
const agreementAccept = document.getElementById("agreementAccept");
const agreementDecline = document.getElementById("agreementDecline");
const mainContent = document.getElementById("mainContent");
const donationForm = document.getElementById("donationForm");
const donorName = document.getElementById("donorName");
const anonymousToggle = document.getElementById("anonymousToggle");
const amountInput = document.getElementById("amountInput");
const messageInput = document.getElementById("messageInput");
const voluntaryConfirm = document.getElementById("voluntaryConfirm");
const voluntaryCheckLabel = document.querySelector(".voluntary-check");
const charCount = document.getElementById("charCount");
const submitBtn = document.getElementById("submitBtn");
const streamerAvatar = document.getElementById("streamerAvatar");
const streamerName = document.getElementById("streamerName");
const statusBadge = document.getElementById("statusBadge");

const AGREEMENT_KEY = "donation_agreement_accepted";

function initStreamer() {
  streamerAvatar.src = STREAMER.avatar;
  streamerAvatar.alt = STREAMER.name;
  streamerName.textContent = STREAMER.name;

  if (STREAMER.isOnline) {
    statusBadge.classList.add("is-online");
    statusBadge.innerHTML = '<span class="status-dot"></span> ONLINE';
  }
}

function showAgreement() {
  mainContent.classList.add("is-blocked");
  mainContent.setAttribute("aria-hidden", "true");

  requestAnimationFrame(() => {
    agreementOverlay.classList.add("is-visible");
  });
}

function hideAgreement() {
  agreementOverlay.classList.remove("is-visible");
  agreementOverlay.classList.add("is-hidden");

  setTimeout(() => {
    agreementOverlay.style.display = "none";
    mainContent.classList.remove("is-blocked");
    mainContent.classList.add("is-visible");
    mainContent.setAttribute("aria-hidden", "false");
    animateEntrance();
  }, 350);
}

function animateEntrance() {
  const items = document.querySelectorAll(".animate-item");
  requestAnimationFrame(() => {
    items.forEach((item) => item.classList.add("is-visible"));
  });
}

function updateCharCount() {
  const len = messageInput.value.length;
  charCount.textContent = `${len} / ${MAX_MESSAGE_LENGTH}`;
}

function updatePresetHighlight() {
  const value = parseInt(amountInput.value, 10);
  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.classList.toggle(
      "is-active",
      parseInt(btn.dataset.amount, 10) === value,
    );
  });
}

function setAmount(value) {
  amountInput.value = Math.max(MIN_AMOUNT, value);
  updatePresetHighlight();
}

function updateSubmitState() {
  const isConfirmed = voluntaryConfirm.checked;
  submitBtn.disabled = !isConfirmed;
}

function resetForm() {
  donorName.value = "";
  anonymousToggle.checked = false;
  amountInput.value = MIN_AMOUNT;
  messageInput.value = "";
  voluntaryConfirm.checked = false;
  voluntaryCheckLabel?.classList.remove("is-error");
  updateCharCount();
  updatePresetHighlight();
  updateSubmitState();
}

function validateForm() {
  const amount = parseInt(amountInput.value, 10);

  if (isNaN(amount) || amount < MIN_AMOUNT) {
    amountInput.focus();
    shakeElement(amountInput.closest(".amount-input-wrapper"));
    return false;
  }

  if (!anonymousToggle.checked && !donorName.value.trim()) {
    donorName.focus();
    shakeElement(donorName.closest(".input-group"));
    return false;
  }

  if (!voluntaryConfirm.checked) {
    voluntaryCheckLabel?.classList.add("is-error");
    shakeElement(voluntaryCheckLabel);
    voluntaryConfirm.focus();
    return false;
  }

  return true;
}

function shakeElement(el) {
  el.animate(
    [
      { transform: "translateX(0)" },
      { transform: "translateX(-6px)" },
      { transform: "translateX(6px)" },
      { transform: "translateX(-4px)" },
      { transform: "translateX(4px)" },
      { transform: "translateX(0)" },
    ],
    { duration: 400, easing: "ease-in-out" },
  );
}

async function handleSubmit(e) {
  e.preventDefault();

  if (!validateForm()) return;

  submitBtn.disabled = true;
  submitBtn.style.opacity = "0.7";

  const payload = {
    amount: parseInt(amountInput.value, 10),
    username: anonymousToggle.checked ? "Аноним" : donorName.value.trim(),
    message: messageInput.value.trim(),
  };

  try {
    const response = await axios.post(
      `${import.meta.env.API_URL}/payment/create`,
      payload,
    );

    window.location.href = response.data.paymentLink;
  } catch (e) {
    console.error(e);
  }

  alert(`Донат ${payload.amount} ${CURRENCY.symbol} отправлен!\n(демо-режим)`);
  resetForm();
}

function initAgreement() {
  // Показываем соглашение при каждом заходе на страницу
  //sessionStorage.removeItem(AGREEMENT_KEY);
  //showAgreement();

  // agreementAccept.addEventListener("click", () => {
  //   sessionStorage.setItem(AGREEMENT_KEY, "true");
  //   hideAgreement();
  // });

  hideAgreement();

  agreementDecline.addEventListener("click", () => {
    window.location.href = "about:blank";
  });
}

function initForm() {
  amountInput.min = MIN_AMOUNT;

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      setAmount(parseInt(btn.dataset.amount, 10));
    });
  });

  amountInput.addEventListener("input", updatePresetHighlight);
  amountInput.addEventListener("blur", () => {
    const val = parseInt(amountInput.value, 10);
    if (isNaN(val) || val < MIN_AMOUNT) {
      amountInput.value = MIN_AMOUNT;
    }
    updatePresetHighlight();
  });

  messageInput.addEventListener("input", updateCharCount);
  messageInput.maxLength = MAX_MESSAGE_LENGTH;

  voluntaryConfirm.addEventListener("change", () => {
    voluntaryCheckLabel?.classList.remove("is-error");
    updateSubmitState();
  });

  anonymousToggle.addEventListener("change", () => {
    donorName.disabled = anonymousToggle.checked;
    donorName.style.opacity = anonymousToggle.checked ? "0.4" : "1";
  });

  donationForm.addEventListener("submit", handleSubmit);

  updateCharCount();
  updatePresetHighlight();
  updateSubmitState();
}

initStreamer();
initAgreement();
initForm();
