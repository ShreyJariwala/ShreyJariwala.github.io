import "./navigation";
import "./index.css";

const form = document.querySelector("#message-form");
if (form) {
  const input = form.elements.contact;
  const error = form.querySelector("[role=alert]");
  const result = form.querySelector("[role=status]");
  input.oninput = () => {
    error.textContent = "";
    input.removeAttribute("aria-invalid");
  };
  form.onsubmit = async (event) => {
    event.preventDefault();
    const value = input.value.trim();
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const phone =
      /^\+?[\d ().-]+$/.test(value) &&
      /^\d{7,15}$/.test(value.replace(/\D/g, ""));
    if (!email && !phone) {
      error.textContent =
        "Enter an email address or a phone number with 7 to 15 digits.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    const button = form.querySelector("button");
    button.disabled = true;
    result.textContent = "Sending…";
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw Error();
      form.reset();
      result.textContent = "Message sent. Thanks for getting in touch.";
    } catch {
      result.textContent =
        "Couldn’t send your message. Try again or use LinkedIn below.";
    } finally {
      button.disabled = false;
    }
  };
}

const route = document.querySelector("[data-demo]");
if (route) {
  const status = route.querySelector("[role=status]");
  route.dataset.step = "0";
  if (route.dataset.demo === "payroll-to-ledger") {
    const send = route.querySelector("[data-payroll]");
    const label = route.querySelector(".track span");
    const split = document.createElement("button");
    split.textContent = label.textContent;
    split.setAttribute(
      "aria-label",
      "Split the payroll label into three fields",
    );
    send.onclick = () => {
      if (route.dataset.step === "2") {
        route.dataset.step = "0";
        status.textContent = "The ledger needs three fields.";
        send.textContent = "Send first row";
        return;
      }
      route.dataset.step = "1";
      status.textContent =
        "Returned. One label won’t fit. Select the label to split it.";
      label.replaceWith(split);
      split.focus({ preventScroll: true });
      send.hidden = true;
    };
    split.onclick = () => {
      route.dataset.step = "2";
      split.replaceWith(label);
      status.textContent =
        "Project, team and task matched. All three rows fit.";
      send.textContent = "Start over";
      send.hidden = false;
      send.focus({ preventScroll: true });
    };
  }
  if (route.dataset.demo === "matching-desk") {
    const start = route.querySelector("[data-match]");
    const reviews = [...route.querySelectorAll("[data-check]")];
    start.onclick = () => {
      if (route.dataset.step !== "0") {
        route.dataset.step = "0";
        for (const row of reviews) {
          delete row.dataset.result;
          row.querySelector("b").textContent = "?";
        }
        start.textContent = "Compare lists";
        status.textContent = "Four pairs to compare.";
        return;
      }
      route.dataset.step = "1";
      status.textContent = "Two exact matches. Review two suggestions.";
      start.textContent = "Start over";
      reviews[0].querySelector("button").focus({ preventScroll: true });
    };
    for (const button of route.querySelectorAll("[data-choice]")) {
      button.onclick = () => {
        const row = button.closest(".pair");
        row.dataset.result = button.dataset.choice;
        row.querySelector("b").textContent = button.dataset.choice;
        const pending = reviews.filter((el) => !el.dataset.result);
        status.textContent =
          button.dataset.choice +
          ". " +
          (pending.length ? "One suggestion left." : "Review complete.");
        (pending[0]?.querySelector("button") || start).focus({
          preventScroll: true,
        });
      };
    }
  }
  if (route.dataset.demo === "project-health") {
    const slider = route.querySelector("input");
    slider.oninput = () => {
      route.dataset.step = slider.value;
      const text = [
        "Six weeks of cumulative values in the same unit.",
        "Compare each week’s planned, earned and spent values.",
        "Spending is ahead of earned value. Site, cost and planning teams review the gap.",
      ][slider.value];
      status.textContent = text;
      slider.setAttribute("aria-valuetext", text);
    };
    slider.oninput();
  }
}
