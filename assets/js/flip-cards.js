/* Paper cards: click anywhere on a card to turn it over and read the abstract. */
(function () {
  "use strict";

  function flip(card, toBack, moveFocus) {
    var inner = card.querySelector(".card__inner");
    var front = card.querySelector(".card__face--front");
    var back = card.querySelector(".card__face--back");
    var from = inner.offsetHeight;

    card.classList.toggle("is-flipped", toBack);
    // The hidden side must not be reachable by Tab or read by a screen reader.
    front.inert = toBack;
    back.inert = !toBack;

    // Animate from the old side's height to the new one's, then let it resize freely.
    inner.style.height = "auto";
    var to = inner.offsetHeight;
    inner.style.height = from + "px";
    void inner.offsetHeight; // apply the starting height before changing it
    inner.style.height = to + "px";
    clearTimeout(card.flipTimer);
    card.flipTimer = setTimeout(function () { inner.style.height = ""; }, 550);

    if (moveFocus) (toBack ? back : front).querySelector(".card__flip").focus({ preventScroll: true });

    // Going back from a long abstract can leave the card above the screen.
    if (!toBack && card.getBoundingClientRect().top < 80) card.scrollIntoView({ block: "start" });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".card--flip"), function (card) {
    card.querySelector(".card__face--back").inert = true;
    card.classList.add("is-ready");
    card.addEventListener("click", function (e) {
      if (e.target.closest("a")) return;                       // links still open the paper
      if (String(window.getSelection())) return;               // the reader is selecting text
      flip(card, !card.classList.contains("is-flipped"), !!e.target.closest(".card__flip"));
    });
  });
})();
