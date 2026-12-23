// Progressive enhancement only: every page works without this file.
(function () {
  "use strict";

  function show(el, visible) {
    if (el) el.hidden = !visible;
  }

  // The error message is referenced by aria-describedby only while it is shown, so assistive
  // technology never reads an error that is not there.
  function markInvalid(input, errorEl, invalid) {
    input.setAttribute("aria-invalid", invalid ? "true" : "false");
    show(errorEl, invalid);
    var ids = (input.getAttribute("aria-describedby") || "").split(/\s+/).filter(function (id) {
      return id && id !== errorEl.id;
    });
    if (invalid) ids.push(errorEl.id);
    if (ids.length) input.setAttribute("aria-describedby", ids.join(" "));
    else input.removeAttribute("aria-describedby");
  }

  // Sign-in form: inline errors, focus moves to the first invalid field.
  var login = document.getElementById("login");
  if (login) {
    login.addEventListener("submit", function (event) {
      event.preventDefault();
      var email = login.elements.email;
      var password = login.elements.password;
      var emailBad = !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value);
      var passwordBad = password.value.length < 12;
      markInvalid(email, document.getElementById("email-error"), emailBad);
      markInvalid(password, document.getElementById("password-error"), passwordBad);
      var status = document.getElementById("login-status");
      if (emailBad) {
        email.focus();
        status.textContent = "";
      } else if (passwordBad) {
        password.focus();
        status.textContent = "";
      } else {
        status.textContent = "Signed in. Loading your dashboard.";
        setTimeout(function () {
          window.location.href = "dashboard.html";
        }, 800);
      }
    });
  }

  // Payout form.
  var payout = document.getElementById("payout");
  if (payout) {
    var patterns = {
      trc20: /^T[1-9A-HJ-NP-Za-km-z]{33}$/,
      erc20: /^0x[a-fA-F0-9]{40}$/,
      sepa: /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/,
    };
    payout.addEventListener("submit", function (event) {
      event.preventDefault();
      var amount = payout.elements.amount;
      var address = payout.elements.address;
      var network = payout.elements.network.value;
      var amountBad = !/^\d+(\.\d{1,8})?$/.test(amount.value) || Number(amount.value) <= 0;
      var addressBad = !patterns[network].test(address.value.replace(/\s+/g, ""));
      markInvalid(amount, document.getElementById("amount-error"), amountBad);
      markInvalid(address, document.getElementById("address-error"), addressBad);
      var status = document.getElementById("payout-status");
      if (amountBad) {
        amount.focus();
        status.textContent = "";
      } else if (addressBad) {
        address.focus();
        status.textContent = "";
      } else {
        var fee = (Number(amount.value) * 0.005).toFixed(8).replace(/\.?0+$/, "");
        status.textContent = "Ready to review: " + amount.value + " plus a fee of " + fee + ".";
      }
    });
  }

  // Ticker pause.
  var toggle = document.getElementById("ticker-toggle");
  if (toggle) {
    toggle.addEventListener("click", function () {
      var paused = toggle.getAttribute("aria-pressed") !== "true";
      toggle.setAttribute("aria-pressed", String(paused));
      toggle.textContent = paused ? "Resume rates" : "Pause rates";
      document.getElementById("ticker").classList.toggle("paused", paused);
    });
  }

  // Switches.
  Array.prototype.forEach.call(document.querySelectorAll('[role="switch"]'), function (sw) {
    sw.addEventListener("click", function () {
      var on = sw.getAttribute("aria-checked") !== "true";
      sw.setAttribute("aria-checked", String(on));
      sw.textContent = on ? "On" : "Off";
    });
  });

  // Dialog: native <dialog> gives focus trap, Escape and backdrop; we add return-focus and status.
  var openBtn = document.getElementById("open-rotate");
  var dialog = document.getElementById("rotate-dialog");
  if (openBtn && dialog) {
    openBtn.addEventListener("click", function () {
      dialog.showModal();
      document.getElementById("cancel-rotate").focus();
    });
    dialog.addEventListener("close", function () {
      openBtn.focus();
    });
    document.getElementById("cancel-rotate").addEventListener("click", function () {
      dialog.close();
    });
    document.getElementById("confirm-rotate").addEventListener("click", function () {
      dialog.close();
      document.getElementById("settings-status").textContent = "API key rotated. Update your integrations.";
    });
  }
})();
