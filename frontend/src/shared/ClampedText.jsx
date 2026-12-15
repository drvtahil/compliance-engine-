import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";

// Text cut off after 2 lines. A "View full question" button appears ONLY when the
// text is actually cut off; clicking it opens the whole text in place.
// `children` render under the text (e.g. the chapter / rule line); `actions` sit
// next to the button (e.g. the View Rule button).
export default function ClampedText({ text, className = "", label = "full question", children, actions }) {
  const ref = useRef(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const check = () => { if (!expanded) setOverflows(el.scrollHeight > el.clientHeight + 1); };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, [text, expanded]);

  const showToggle = overflows || expanded;

  return (
    <div>
      <div ref={ref} className={`${expanded ? "whitespace-pre-line break-words" : "line-clamp-2"} ${className}`}>{text}</div>
      {children}
      {(showToggle || actions) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
          {showToggle && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-0.5 text-[10.5px] font-bold text-[#0b3f3c] hover:text-[#ff5a36]"
            >
              {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
              {expanded ? `Hide ${label}` : `View ${label}`}
            </button>
          )}
          {actions}
        </div>
      )}
    </div>
  );
}
