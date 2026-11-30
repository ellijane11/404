// Show the missing address
document.getElementById("path").textContent = location.pathname;

// Guess how they got here
const ref = document.referrer;
let reason = "You may have typed the address or used an old bookmark.";
if (ref) {
  reason = new URL(ref).origin === location.origin
    ? "A link on this site seems to be broken."
    : "A link from another website may have brought you here.";
}
document.getElementById("reason").textContent = reason;

// Interaction: replace with your own idea
document.getElementById("action").addEventListener("click", () => {
  document.getElementById("result").textContent = "You found a clue.";
});
