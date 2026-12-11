(() => {
  const STYLE_ID = "delivery-animation-styles";
  const OVERLAY_ID = "delivery-animation-overlay";
  const STAMP_PRESS_SOUND_FILE = "./はんこ.mp3";
  const STAMP_VARIANTS = [
    { id: "seal-3", label: "スタンプA", imageSrc: "./シーリングスタンプ3.png" },
    { id: "seal-4", label: "スタンプB", imageSrc: "./シーリングスタンプ4.png" },
    { id: "seal-6", label: "スタンプC", imageSrc: "./シーリングスタンプ6.png" },
    { id: "seal-7", label: "スタンプD" , imageSrc: "./シーリングスタンプ7.png" },
    { id: "seal-8", label: "スタンプE", imageSrc: "./シーリングスタンプ8.png" },
    { id: "seal-9", label: "スタンプF", imageSrc: "./シーリングスタンプ9.png" },
    { id: "seal-10", label: "スタンプG", imageSrc: "./シーリングスタンプ10.png" },
    { id: "seal-11", label: "スタンプH", imageSrc: "./シーリングスタンプ11.png" }, 
    { id: "seal-12", label: "スタンプI", imageSrc: "./シーリングスタンプ12.png" },
    { id: "seal-13", label: "スタンプJ", imageSrc: "./シーリングスタンプ13 .png" },
  ];
  const FLAP_COLOR_VARIANTS = [
    {
      id: "flap-rose",
      background: "linear-gradient(180deg, #f6d6d1 0%, #efe7e4 100%)",
      border: "rgba(186, 166, 156, 0.98)",
      insetShadow: "rgba(255, 255, 255, 0.95)",
    },
    {
      id: "flap-amber",
      background: "linear-gradient(180deg, #f4dfc3 0%, #ede5d8 100%)",
      border: "rgba(188, 170, 145, 0.98)",
      insetShadow: "rgba(255, 253, 248, 0.92)",
    },
    {
      id: "flap-mint",
      background: "linear-gradient(180deg, #d9ece4 0%, #e6edea 100%)",
      border: "rgba(152, 178, 166, 0.98)",
      insetShadow: "rgba(245, 255, 251, 0.92)",
    },
    {
      id: "flap-sky",
      background: "linear-gradient(180deg, #d8e5f5 0%, #e8ebf1 100%)",
      border: "rgba(152, 168, 194, 0.98)",
      insetShadow: "rgba(244, 249, 255, 0.92)",
    },
    {
      id: "flap-lavender",
      background: "linear-gradient(180deg, #e6d9f2 0%, #ebe7f2 100%)",
      border: "rgba(170, 154, 188, 0.98)",
      insetShadow: "rgba(248, 243, 255, 0.92)",
    },
    {
      id: "flap-charcoal",
      background: "linear-gradient(180deg, #c8c8d0 0%, #e2e2e7 100%)",
      border: "rgba(132, 132, 146, 0.98)",
      insetShadow: "rgba(245, 245, 250, 0.88)",
    },
  ];

  let stampPressAudio = null;

  function prepareStampPressAudio() {
    if (stampPressAudio) {
      return;
    }

    stampPressAudio = new Audio(STAMP_PRESS_SOUND_FILE);
    stampPressAudio.preload = "auto";
    stampPressAudio.load();
  }
//OK1
  function playStampPressAudio() {
    if (!stampPressAudio) {
      prepareStampPressAudio();
    }

    if (!stampPressAudio) {
      return;
    }

    stampPressAudio.currentTime = 0;
    const playPromise = stampPressAudio.play();
    if (!playPromise || typeof playPromise.catch !== "function") {
      return;
    }

    playPromise.catch(() => {
      const oneShot = new Audio(STAMP_PRESS_SOUND_FILE);
      oneShot.play().catch(() => {});
    });
  }

  //OK2
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) {
      return;
    }

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .delivery-animation-overlay {
        position: fixed;
        inset: 0;
        z-index: 1200;
        display: grid;
        place-items: center;
        background: rgba(0, 0, 0, 0.18);
        backdrop-filter: blur(5px) brightness(0.82);
        opacity: 0;
        transition: opacity 260ms ease;
      }

      .delivery-animation-overlay.is-visible {
        opacity: 1;
      }

      .delivery-animation-stage {
        position: relative;
        width: min(86vw, 460px);
        height: min(66vw, 340px);
        display: grid;
        place-items: center;
        --delivery-shift-up: -108px;
        z-index: 1;
      }

      .delivery-animation-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.28);
        z-index: 0;
      }

      .delivery-animation-envelope {
        position: relative;
        z-index: 2;
        width: min(74vw, 340px);
        height: min(54vw, 280px);
        perspective: 1000px;
        transform-style: preserve-3d;
        transform: translateY(calc(16px + var(--delivery-shift-up))) scale(0.94);
        animation: delivery-envelope-in 1220ms ease forwards;
      }

      .delivery-envelope-back {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: 62%;
        border-radius: 18px;
        background: linear-gradient(180deg, #dfdddd 0%, #c1c0c0 100%);
        border: 2px solid rgba(206, 200, 192, 0.95);
        box-shadow: 0 24px 46px rgba(84, 66, 49, 0.18);
        z-index: 1;
      }

      .delivery-envelope-pocket {
        position: absolute;
        left: 4%;
        top: 8%;
        width: 92%;
        height: 56%;
        border-radius: 12px;
        overflow: hidden;
        z-index: 3;
      }

      .delivery-envelope-front {
        position: absolute;
        left: 0;
        bottom: 0;
        width: 100%;
        height: calc(42% + 50px);
        border-radius: 20px 20px 20px 20px;
        clip-path: polygon(0 0, 0% 0, 50% 55px, 100% 0, 100% 0, 100% 100%, 0 100%);
        background:
          linear-gradient(135deg, transparent 49%, rgba(226, 221, 214, 0.95) 50%, transparent 51%),
          linear-gradient(225deg, transparent 49%, rgba(226, 221, 214, 0.95) 50%, transparent 51%),
          linear-gradient(180deg, #fefefe 0%, #f3f3f3 100%);
        background-size: 50% 100%, 50% 100%, 100% 100%;
        background-position: left top, right top, center;
        background-repeat: no-repeat;
        border-left: 2px solid rgba(206, 200, 192, 0.95);
        border-right: 2px solid rgba(206, 200, 192, 0.95);
        border-bottom: 2px solid rgba(206, 200, 192, 0.95);
        z-index: 4;
      }

      .delivery-envelope-front::before {
        content: "";
        position: absolute;
        left: 50%;
        top: 0;
        width: 34%;
        height: 44px;
        transform: translateX(-50%);
        background:
          linear-gradient(57deg, transparent 46%, rgba(182, 173, 163, 0.98) 46%, rgba(182, 173, 163, 0.98) 54%, transparent 54%) left top / 50% 100% no-repeat,
          linear-gradient(-57deg, transparent 46%, rgba(182, 173, 163, 0.98) 46%, rgba(182, 173, 163, 0.98) 54%, transparent 54%) right top / 50% 100% no-repeat;
        pointer-events: none;
      }

      .delivery-envelope-triangle {
        position: absolute;
        left: 0;
        top: 95px;
        width: 100%;
        height: calc(42% + 50px);
        clip-path: polygon(0% 7%, 100% 7%, 50% 90px);
        background: var(--flap-background, linear-gradient(180deg, #f6d6d1 0%, #efe7e4 100%));
        border: 3px solid var(--flap-border, rgba(186, 166, 156, 0.98));
        border-bottom: none;
        box-shadow: 0 -1px 0 var(--flap-inset-shadow, rgba(255, 255, 255, 0.95)) inset;
        z-index: 5;
        opacity: 0;
        transform-origin: center top;
        animation: delivery-triangle-fade-in 520ms ease forwards 1450ms;
      }

      .delivery-stamp-rail {
        position: absolute;
        left: 50%;
        bottom: -4px;
        width: min(84vw, 430px);
        transform: translate(-50%, 28px);
        opacity: 0;
        pointer-events: none;
        z-index: 8;
        transition: opacity 220ms ease, transform 220ms ease;
      }

      .delivery-stamp-rail.is-visible {
        opacity: 1;
        transform: translate(-50%, 0);
        pointer-events: auto;
      }

      .delivery-stamp-rail__title {
        margin: 0 0 10px;
        color: #f5eee7;
        font-family: "Klee One", sans-serif;
        font-size: 0.95rem;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-align: center;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.36);
      }

      .delivery-stamp-strip {
        display: flex;
        gap: 12px;
        overflow-x: auto;
        padding: 6px 6px 12px;
        scroll-snap-type: x proximity;
        -webkit-overflow-scrolling: touch;
      }

      .delivery-stamp-strip::-webkit-scrollbar {
        height: 8px;
      }

      .delivery-stamp-strip::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.28);
        border-radius: 999px;
      }

      .delivery-stamp-button {
        flex: 0 0 auto;
        min-width: 86px;
        border: 0;
        background: transparent;
        color: #f5eee7;
        cursor: pointer;
        scroll-snap-align: center;
        display: grid;
        justify-items: center;
        gap: 8px;
        padding: 0;
      }

      .delivery-stamp-button:disabled {
        cursor: default;
      }

      .delivery-stamp-button.is-selected .delivery-stamp-button__seal {
        transform: scale(1.08);
        box-shadow:
          inset 0 4px 10px rgba(255, 255, 255, 0.15),
          0 0 0 3px rgba(255, 255, 255, 0.16),
          0 14px 26px rgba(0, 0, 0, 0.26);
      }

      .delivery-stamp-button__seal {
        width: 66px;
        height: 66px;
        display: grid;
        place-items: center;
        border-radius: 50%;
        box-shadow:
          0 10px 22px rgba(0, 0, 0, 0.22);
        transition: transform 160ms ease, box-shadow 160ms ease;
      }

      .delivery-stamp-button__seal img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        user-select: none;
        pointer-events: none;
      }

      .delivery-stamp-button:hover .delivery-stamp-button__seal {
        transform: translateY(-2px) scale(1.04);
      }

      .delivery-stamp-button__label {
        font-family: "Klee One", sans-serif;
        font-size: 0.78rem;
        letter-spacing: 0.04em;
        white-space: nowrap;
        text-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
      }

      .delivery-stamp-seal {
        position: absolute;
        left: 0;
        top: 0;
        width: 66px;
        height: 66px;
        border-radius: 50%;
        display: grid;
        place-items: center;
        overflow: visible;
        box-shadow:
          0 12px 26px rgba(0, 0, 0, 0.24);
        opacity: 0;
        transform: scale(0.4) rotate(-18deg);
        transform-origin: center center;
        transition: opacity 180ms ease, transform 260ms cubic-bezier(0.16, 0.86, 0.22, 1);
        pointer-events: none;
        z-index: 9;
      }

      .delivery-stamp-seal img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
        user-select: none;
        pointer-events: none;
      }

      .delivery-stamp-seal.is-visible {
        opacity: 1;
        transform: scale(1) rotate(-8deg);
      }

      .delivery-animation-letter {
        position: absolute;
        z-index: 1;
        left: 50%;
        bottom: 0;
        width: min(44vw, 194px);
        height: min(30vw, 138px);
        border-radius: 12px;
        background: linear-gradient(180deg, #eeeded 0%, #e5e5e5 100%);
        border: 1px solid rgba(214, 209, 203, 0.95);
        box-shadow: 0 14px 28px rgba(74, 58, 44, 0.16);
        transform: translate(-50%, calc(-214% + var(--delivery-shift-up))) scale(0.94) rotate(-1.6deg);
        opacity: 0;
        will-change: transform, opacity;
        animation: delivery-letter-insert 1750ms cubic-bezier(0.16, 0.86, 0.22, 1) forwards 120ms;
      }

      .delivery-animation-letter.is-stamping {
        z-index: 6;
      }

      .delivery-animation-letter::before {
        content: "";
        position: absolute;
        left: 14px;
        right: 14px;
        top: 22px;
        height: 70px;
        background: repeating-linear-gradient(
          to bottom,
          rgba(196, 189, 181, 0.85) 0 1px,
          transparent 1px 14px
        );
        pointer-events: none;
      }

      .delivery-animation-letter::after {
        content: none;
      }

      .delivery-animation-label {
        position: absolute;
        left: 50%;
        bottom: -62px;
        transform: translateX(-50%);
        color: #f5eee7;
        font-family: "Klee One", sans-serif;
        font-size: 1rem;
        letter-spacing: 0.04em;
        white-space: nowrap;
        text-shadow: 0 2px 10px rgba(0, 0, 0, 0.35);
      }

      @keyframes delivery-envelope-in {
        0% {
          opacity: 0;
          transform: translateY(calc(28px + var(--delivery-shift-up))) scale(0.84);
        }
        60% {
          opacity: 1;
          transform: translateY(calc(-3px + var(--delivery-shift-up))) scale(1);
        }
        100% {
          opacity: 1;
          transform: translateY(var(--delivery-shift-up)) scale(1);
        }
      }

      @keyframes delivery-letter-insert {
        0% {
          opacity: 0;
          transform: translate(-50%, calc(-214% + var(--delivery-shift-up))) scale(0.94) rotate(-1.6deg);
        }
        8% {
          opacity: 1;
        }
        100% {
          opacity: 1;
          transform: translate(-50%, calc(0% + 180px + var(--delivery-shift-up))) scale(1) rotate(0deg);
        }
      }

      @keyframes delivery-triangle-fade-in {
        0% {
          opacity: 0;
          transform: translateY(-10px);
        }
        100% {
          opacity: 1;
          transform: translateY(0);
        }
      }

      @keyframes delivery-stamp-press {
        0% {
          opacity: 0;
          transform: translateY(-18px) scale(0.35) rotate(-18deg);
          filter: blur(1px);
        }
        65% {
          opacity: 1;
          transform: translateY(3px) scale(1.06) rotate(-8deg);
          filter: blur(0);
        }
        100% {
          opacity: 1;
          transform: translateY(0) scale(1) rotate(-8deg);
          filter: blur(0);
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .delivery-animation-overlay,
        .delivery-animation-envelope,
        .delivery-animation-letter,
        .delivery-envelope-triangle,
        .delivery-stamp-rail,
        .delivery-stamp-seal {
          animation: none !important;
          transition: none !important;
        }

        .delivery-animation-overlay {
          opacity: 1;
        }

        .delivery-animation-envelope {
          transform: none;
          opacity: 1;
        }

        .delivery-animation-letter {
          opacity: 1;
          transform: translate(-50%, calc(0% + 25px + var(--delivery-shift-up))) scale(1);
        }

        .delivery-envelope-triangle {
          opacity: 1;
          transform: none;
        }

        .delivery-stamp-rail {
          opacity: 1;
          transform: translate(-50%, 0);
          pointer-events: auto;
        }

        .delivery-stamp-seal {
          opacity: 1;
          transform: scale(1) rotate(-8deg);
        }
      }
    `;

    document.head.appendChild(style);
  }

  function buildOverlay(draft) {
    const overlay = document.createElement("div");
    overlay.id = OVERLAY_ID;
    overlay.className = "delivery-animation-overlay";
    overlay.setAttribute("aria-hidden", "true");

    const backdrop = document.createElement("div");
    backdrop.className = "delivery-animation-backdrop";

    const stage = document.createElement("div");
    stage.className = "delivery-animation-stage";

    const envelope = document.createElement("div");
    envelope.className = "delivery-animation-envelope";

    const envelopeBack = document.createElement("div");
    envelopeBack.className = "delivery-envelope-back";

    const envelopeFront = document.createElement("div");
    envelopeFront.className = "delivery-envelope-front";

    const envelopeTriangle = document.createElement("div");
    envelopeTriangle.className = "delivery-envelope-triangle";
    const flapVariant = FLAP_COLOR_VARIANTS[Math.floor(Math.random() * FLAP_COLOR_VARIANTS.length)] || FLAP_COLOR_VARIANTS[0];
    envelopeTriangle.style.setProperty("--flap-background", flapVariant.background);
    envelopeTriangle.style.setProperty("--flap-border", flapVariant.border);
    envelopeTriangle.style.setProperty("--flap-inset-shadow", flapVariant.insetShadow);

    const stampRail = document.createElement("div");
    stampRail.className = "delivery-stamp-rail";
    stampRail.setAttribute("aria-hidden", "true");

    const stampTitle = document.createElement("p");
    stampTitle.className = "delivery-stamp-rail__title";
    stampTitle.textContent = "シーリングスタンプを選んで押してください";

    const stampStrip = document.createElement("div");
    stampStrip.className = "delivery-stamp-strip";

    const envelopePocket = document.createElement("div");
    envelopePocket.className = "delivery-envelope-pocket";

    const letter = document.createElement("div");
    letter.className = "delivery-animation-letter";

    const label = document.createElement("div");
    label.className = "delivery-animation-label";
    label.textContent = draft?.title?.trim() ? `「${draft.title.trim()}」を送信中` : "手紙を送信中";

    const buildStampButton = (variant) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "delivery-stamp-button";
      button.dataset.stampId = variant.id;

      const seal = document.createElement("span");
      seal.className = "delivery-stamp-button__seal";

      const stampImage = document.createElement("img");
      stampImage.src = variant.imageSrc;
      stampImage.alt = `${variant.label} のシーリングスタンプ`;
      stampImage.loading = "eager";
      stampImage.decoding = "async";
      seal.appendChild(stampImage);

      const text = document.createElement("span");
      text.className = "delivery-stamp-button__label";
      text.textContent = variant.label;

      button.appendChild(seal);
      button.appendChild(text);

      return button;
    };

    STAMP_VARIANTS.forEach((variant) => {
      stampStrip.appendChild(buildStampButton(variant));
    });

    stampRail.appendChild(stampTitle);
    stampRail.appendChild(stampStrip);

    envelope.appendChild(envelopeBack);
    envelopePocket.appendChild(letter);
    envelope.appendChild(envelopePocket);
    envelope.appendChild(envelopeFront);
    envelope.appendChild(envelopeTriangle);
    stage.appendChild(envelope);
    stage.appendChild(label);
    stage.appendChild(stampRail);
    overlay.appendChild(backdrop);
    overlay.appendChild(stage);

    return { overlay, stage, stampRail, stampStrip, letter, envelopeTriangle };
  }

  function playDeliveryAnimation(draft = {}) {
    ensureStyles();
    prepareStampPressAudio();

    return new Promise((resolve) => {
      const existing = document.getElementById(OVERLAY_ID);
      if (existing) {
        existing.remove();
      }

      const { overlay, stage, stampRail, stampStrip, letter, envelopeTriangle } = buildOverlay(draft);
      document.body.appendChild(overlay);

      window.requestAnimationFrame(() => {
        overlay.classList.add("is-visible");
      });

      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const stampRevealDelay = reduceMotion ? 80 : 2050;
      let finished = false;
      let revealTimer = null;

      const finishWithStamp = (variant) => {
        if (finished) {
          return;
        }

        finished = true;
        if (revealTimer) {
          window.clearTimeout(revealTimer);
        }

        stampRail.classList.remove("is-visible");
        stampStrip.querySelectorAll("button").forEach((button) => {
          button.disabled = true;
        });

        playStampPressAudio();
        letter.classList.add("is-stamping");

        const seal = document.createElement("div");
        seal.className = "delivery-stamp-seal";

        const stampedImage = document.createElement("img");
        stampedImage.src = variant.imageSrc;
        stampedImage.alt = "";
        stampedImage.loading = "eager";
        stampedImage.decoding = "async";
        seal.appendChild(stampedImage);

        seal.style.left = "0px";
        seal.style.top = "0px";
        seal.style.animation = "delivery-stamp-press 420ms cubic-bezier(0.16, 0.86, 0.22, 1) forwards";

        stage.appendChild(seal);
        const stageRect = stage.getBoundingClientRect();
        const triangleRect = envelopeTriangle.getBoundingClientRect();
        const sealSize = 66;
        const triangleApexX = triangleRect.left - stageRect.left + triangleRect.width / 2;
        const triangleApexY = triangleRect.top - stageRect.top + 90;
        const sealLeft = Math.max(10, triangleApexX - sealSize / 2);
        const sealTop = Math.max(10, triangleApexY - sealSize / 2);
        seal.style.left = `${sealLeft}px`;
        seal.style.top = `${sealTop}px`;

        window.requestAnimationFrame(() => {
          seal.classList.add("is-visible");
        });

        window.setTimeout(() => {
          overlay.classList.remove("is-visible");
          window.setTimeout(() => {
            overlay.remove();
            resolve(variant);
          }, 260);
        }, 1200);
      };

      stampStrip.querySelectorAll("button").forEach((button) => {
        button.addEventListener("click", () => {
          if (finished) {
            return;
          }

          const variant = STAMP_VARIANTS.find((item) => item.id === button.dataset.stampId) || STAMP_VARIANTS[0];
          stampStrip.querySelectorAll("button").forEach((candidate) => {
            candidate.disabled = true;
            candidate.classList.toggle("is-selected", candidate === button);
          });

          const selectedVariant = variant || STAMP_VARIANTS[0];
          finishWithStamp(selectedVariant);
        });
      });

      revealTimer = window.setTimeout(() => {
        if (!finished) {
          stampRail.classList.add("is-visible");
        }
      }, stampRevealDelay);
    });
  }

  window.playDeliveryAnimation = playDeliveryAnimation;
})();