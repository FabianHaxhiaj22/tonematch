// Every "Analyse my colours" button opens a note: these are pictures of a page, not the app.
document.body.insertAdjacentHTML(
  "beforeend",
  '<div class="sheet" id="sheet" role="dialog" aria-modal="true" aria-label="Next step"><div><h2>Next: your photo</h2><p>In the real app this opens the photo step. This is a concept, so nothing is uploaded or analysed.</p><button class="btn solid" id="close">Back to the concept</button></div></div>',
);
const sheet = document.getElementById("sheet");
document.addEventListener("click", (e) => {
  if (e.target.closest("[data-start]")) {
    e.preventDefault();
    sheet.classList.add("on");
    document.getElementById("close").focus();
  }
  if (e.target.id === "close" || e.target === sheet) sheet.classList.remove("on");
});
document.addEventListener("keydown", (e) => e.key === "Escape" && sheet.classList.remove("on"));
