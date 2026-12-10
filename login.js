// Client-side only demo: validates in the browser, then shows a mocked success.
var MIN_PASSWORD_LENGTH = 8;
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var LOADING_DELAY_MS = 1000;
var SUCCESS_MESSAGE = "Signed in successfully (demo only, no backend).";

function validateEmail(value) {
  var email = typeof value === "string" ? value.trim() : "";
  if (!email) {
    return "Email is required.";
  }
  if (!EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address.";
  }
  return "";
}

function validatePassword(value) {
  var password = typeof value === "string" ? value : "";
  if (!password) {
    return "Password is required.";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return "Password must be at least " + MIN_PASSWORD_LENGTH + " characters.";
  }
  return "";
}

function init() {
  if (typeof document === "undefined") {
    return;
  }
  var form = document.getElementById("login-form");
  if (!form) {
    return;
  }
  var submitButton = document.getElementById("submit");
  var toggle = document.getElementById("toggle-password");
  var status = document.getElementById("form-status");
  var fields = [
    { input: document.getElementById("email"), error: document.getElementById("email-error"), validate: validateEmail },
    { input: document.getElementById("password"), error: document.getElementById("password-error"), validate: validatePassword }
  ];
  var loading = false;

  function showError(field, message) {
    field.error.textContent = message;
    if (message) {
      field.input.setAttribute("aria-invalid", "true");
    } else {
      field.input.removeAttribute("aria-invalid");
    }
  }

  function checkField(field) {
    var message = field.validate(field.input.value);
    showError(field, message);
    return message;
  }

  fields.forEach(function (field) {
    field.input.addEventListener("blur", function () {
      checkField(field);
    });
    field.input.addEventListener("input", function () {
      // Any edit makes an earlier success message stale.
      status.textContent = "";
      // Only re-check an error that is already shown; typing never adds a new one.
      if (field.error.textContent) {
        checkField(field);
      }
    });
  });

  toggle.addEventListener("click", function () {
    var password = fields[1].input;
    var reveal = password.type === "password";
    password.type = reveal ? "text" : "password";
    toggle.textContent = reveal ? "Hide" : "Show";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (loading) {
      return;
    }
    status.textContent = "";

    var firstInvalid = null;
    fields.forEach(function (field) {
      if (checkField(field) && !firstInvalid) {
        firstInvalid = field.input;
      }
    });
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    loading = true;
    // aria-disabled, not disabled, so the pressed button keeps keyboard focus.
    submitButton.setAttribute("aria-disabled", "true");
    submitButton.setAttribute("aria-busy", "true");
    submitButton.textContent = "Signing in…";

    setTimeout(function () {
      loading = false;
      submitButton.removeAttribute("aria-disabled");
      submitButton.removeAttribute("aria-busy");
      submitButton.textContent = "Sign in";
      status.textContent = SUCCESS_MESSAGE;
    }, LOADING_DELAY_MS);
  });
}

init();
