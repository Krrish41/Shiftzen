import { useState } from "react";
import { findGap, writeRequest } from "../request.js";

export default function RequestMessage({ move }) {
  const [status, setStatus] = useState(null);
  const text = writeRequest(move);
  const gap = findGap(move);

  // Returns true if the message is complete. Otherwise it says what is missing and goes there.
  function isReady() {
    if (!gap) return true;
    setStatus({ text: gap.message, gap: gap.field });
    document.getElementById(gap.field).focus();
    return false;
  }

  async function copyMessage() {
    if (!isReady()) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus({ text: "Message copied", message: text });
    } catch {
      setStatus({ text: "The browser did not allow copying. Select the text and copy it by hand.", message: text });
    }
  }

  function openIfReady(event) {
    if (!isReady()) event.preventDefault();
  }

  // A note about an older state of the form would be wrong, so it goes away with the next change.
  const isCurrent = status && (status.gap ? status.gap === gap?.field : status.message === text);

  return (
    <section aria-labelledby="message-title" className="lg:sticky lg:top-6">
      <h2 id="message-title" className="text-lg">
        Your message
      </h2>
      <p id="message" className="mt-3 bg-tint p-4 wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
      <div className="mt-4 grid grid-cols-3 gap-2">
        <button type="button" className="button button-main justify-center px-2" onClick={copyMessage}>
          Copy
        </button>
        <a
          className="button justify-center px-2"
          href={`https://wa.me/?text=${encodeURIComponent(text)}`}
          target="_blank"
          rel="noreferrer"
          onClick={openIfReady}
        >
          WhatsApp
        </a>
        <a
          className="button justify-center px-2"
          href={`mailto:?subject=${encodeURIComponent("Request for a moving quote")}&body=${encodeURIComponent(text)}`}
          onClick={openIfReady}
        >
          E-mail
        </a>
      </div>
      <p role="status" className={`mt-3 min-h-6 ${status?.gap ? "text-error" : ""}`}>
        {isCurrent && status.text}
      </p>
    </section>
  );
}
