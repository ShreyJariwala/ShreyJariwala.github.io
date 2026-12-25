import "./components/Header.css";

const menus = document.querySelectorAll(".site-nav details");
function closeMenus(inside) {
  for (const menu of menus) if (!menu.contains(inside)) menu.open = false;
}
document.addEventListener("click", (event) =>
  closeMenus(event.target.closest("a") ? null : event.target),
);
document.addEventListener("focusin", (event) => closeMenus(event.target));
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  for (const menu of menus)
    if (menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
});
