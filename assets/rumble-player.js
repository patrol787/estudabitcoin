/* Modal de reprodução dos vídeos originais. O iframe do Rumble só entra no DOM
   depois de um clique, e sai ao fechar, para o áudio parar e a página abrir
   sem pedidos a terceiros. */
(function () {
  var EMBED_ORIGIN = "https://rumble.com";
  var modal = document.getElementById("rumble-modal");
  var dialog = modal ? modal.querySelector(".rumble-modal-dialog") : null;
  var titleEl = document.getElementById("rumble-modal-title");
  var stage = document.getElementById("rumble-modal-stage");
  var closeBtn = modal ? modal.querySelector(".rumble-modal-close") : null;
  var lastTrigger = null;
  var open = false;

  if (!modal || !dialog || !titleEl || !stage || !closeBtn) return;

  function isRumbleOrigin(origin) {
    if (!origin) return false;
    if (origin === EMBED_ORIGIN) return true;
    try {
      var host = new URL(origin).hostname;
      return host === "rumble.com" || host.slice(-11) === ".rumble.com";
    } catch (err) {
      return false;
    }
  }

  function messageMeansEnded(data) {
    var payload = data;
    var eventName;
    if (typeof payload === "string") {
      try {
        payload = JSON.parse(payload);
      } catch (err) {
        eventName = payload.toLowerCase();
        return eventName === "ended" || eventName === "videoend" || eventName === "finish";
      }
    }
    if (!payload || typeof payload !== "object") return false;
    eventName = String(payload.event || payload.type || payload.name || "").toLowerCase();
    return eventName === "ended" || eventName === "videoend" || eventName === "finish" || eventName === "complete";
  }

  function focusableNodes() {
    return dialog.querySelectorAll('button, [href], iframe, [tabindex]:not([tabindex="-1"])');
  }

  function setPageInert(inert) {
    var nodes = [
      document.querySelector(".skip-link"),
      document.querySelector(".site-header"),
      document.getElementById("main"),
      document.querySelector(".site-footer")
    ];
    var i;
    for (i = 0; i < nodes.length; i++) {
      if (!nodes[i]) continue;
      if (inert) nodes[i].setAttribute("inert", "");
      else nodes[i].removeAttribute("inert");
    }
  }

  function embedSrc(base) {
    var url = new URL(base, EMBED_ORIGIN);
    url.searchParams.set("autoplay", "1");
    return url.toString();
  }

  function openModal(trigger) {
    var card = trigger.closest("[data-rumble-embed]");
    var embed;
    var aspect;
    var title;
    var iframe;
    if (!card) return;
    embed = card.getAttribute("data-rumble-embed");
    aspect = card.getAttribute("data-rumble-aspect") === "short" ? "short" : "wide";
    title = (card.querySelector(".card-title") || {}).textContent || "Vídeo";
    if (!embed) return;

    lastTrigger = trigger;
    titleEl.textContent = title.replace(/\s+/g, " ").trim();
    dialog.classList.toggle("is-short", aspect === "short");
    dialog.classList.toggle("is-wide", aspect !== "short");

    iframe = document.createElement("iframe");
    iframe.src = embedSrc(embed);
    iframe.title = titleEl.textContent;
    iframe.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "");
    iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
    stage.replaceChildren(iframe);

    modal.hidden = false;
    document.body.classList.add("rumble-modal-open");
    setPageInert(true);
    open = true;
    closeBtn.focus();
  }

  function closeModal() {
    if (!open) return;
    stage.replaceChildren();
    modal.hidden = true;
    document.body.classList.remove("rumble-modal-open");
    setPageInert(false);
    open = false;
    if (lastTrigger && typeof lastTrigger.focus === "function") lastTrigger.focus();
    lastTrigger = null;
  }

  document.addEventListener("click", function (event) {
    var trigger = event.target.closest(".rumble-play");
    if (!trigger) return;
    if (event.defaultPrevented) return;
    if (event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openModal(trigger);
  });

  modal.addEventListener("click", function (event) {
    if (event.target.closest("[data-rumble-close]")) closeModal();
  });

  document.addEventListener("keydown", function (event) {
    var nodes;
    var first;
    var last;
    if (!open) return;
    if (event.key === "Escape") {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== "Tab") return;
    nodes = focusableNodes();
    if (!nodes.length) return;
    first = nodes[0];
    last = nodes[nodes.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("message", function (event) {
    if (!open) return;
    if (!isRumbleOrigin(event.origin)) return;
    if (messageMeansEnded(event.data)) closeModal();
  });
})();
