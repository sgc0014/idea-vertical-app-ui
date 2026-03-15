import { useEffect, useState, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { SlashSkillsOverlay, type Skill } from "@/components/slash-skills-overlay";

const FALLBACK_SKILLS: Skill[] = [
  { id: "stock-overview", name: "Stock Overview", command: "/stock-overview", icon: "Package", description: "Stock health summary with WOS status alerts" },
  { id: "weekly-forecast", name: "Weekly Forecast Report", command: "/weekly-forecast", icon: "TrendingUp", description: "Forecast vs orders comparison report" },
  { id: "low-stock", name: "Low Stock Alert", command: "/low-stock", icon: "AlertTriangle", description: "Critical/warning stock level alerts" },
  { id: "sku-dive", name: "SKU Deep Dive", command: "/sku-dive", icon: "Search", description: "Deep analysis of a specific SKU" },
  { id: "reorder-plan", name: "Reorder Planning", command: "/reorder-plan", icon: "ShoppingCart", description: "Reorder recommendations based on MOQ/forecast" },
  { id: "demand-trends", name: "Demand Trends", command: "/demand-trends", icon: "BarChart3", description: "Demand patterns and forecast accuracy analysis" },
  { id: "supply-risk", name: "Supply Chain Risk", command: "/supply-risk", icon: "ShieldAlert", description: "Supply chain risk assessment" },
  { id: "summary", name: "Executive Summary", command: "/summary", icon: "FileText", description: "Executive-level dashboard summary" },
];

/**
 * Bridges the SlashSkillsOverlay to CopilotKit's internal textarea.
 * Uses a portal to render the overlay without moving DOM nodes.
 */
export function CopilotSlashCommandMenu() {
  const [inputValue, setInputValue] = useState("");
  const [skills, setSkills] = useState<Skill[]>(FALLBACK_SKILLS);
  const [overlayPos, setOverlayPos] = useState<{ bottom: number; right: number; width: number } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const attachedRef = useRef(false);

  // Fetch skills from backend — fall back to defaults if unavailable
  useEffect(() => {
    async function fetchSkills() {
      try {
        const res = await fetch("/api/copilotkit/skills");
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setSkills(
              data.map((s: any) => ({
                id: s.command,
                name: s.name,
                command: s.command,
                icon: s.icon || "Settings",
                description: s.description || "",
              })),
            );
          }
        }
      } catch {
        // Backend unavailable — keep fallback skills
      }
    }
    fetchSkills();
  }, []);

  // Find and listen to CopilotKit's textarea
  useEffect(() => {
    const handleInput = () => {
      const ta = textareaRef.current;
      if (!ta) return;
      setInputValue(ta.value);

      // Calculate position from the textarea's parent (the input area)
      const inputArea = ta.closest("div")?.parentElement;
      if (inputArea) {
        const rect = inputArea.getBoundingClientRect();
        setOverlayPos({
          bottom: window.innerHeight - rect.top + 4,
          right: window.innerWidth - rect.right,
          width: rect.width,
        });
      }
    };

    const findTextarea = () => {
      const ta = document.querySelector(
        'textarea[placeholder*="message"]',
      ) as HTMLTextAreaElement | null;

      if (ta && ta !== textareaRef.current) {
        // Detach from old textarea
        if (textareaRef.current) {
          textareaRef.current.removeEventListener("input", handleInput);
        }
        textareaRef.current = ta;
        attachedRef.current = false;
      }

      if (ta && !attachedRef.current) {
        ta.addEventListener("input", handleInput);
        attachedRef.current = true;
      }
    };

    const observer = new MutationObserver(findTextarea);
    observer.observe(document.body, { childList: true, subtree: true });
    findTextarea();

    return () => {
      observer.disconnect();
      if (textareaRef.current) {
        textareaRef.current.removeEventListener("input", handleInput);
      }
      attachedRef.current = false;
    };
  }, []);

  const handleSelect = useCallback((skill: Skill) => {
    const ta = textareaRef.current;
    if (!ta) return;

    const command = skill.command;

    const nativeSetter = Object.getOwnPropertyDescriptor(
      window.HTMLTextAreaElement.prototype,
      "value",
    )?.set;
    if (nativeSetter) {
      nativeSetter.call(ta, command);
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }

    setInputValue("");
    ta.focus();

    // Auto-submit the slash command
    setTimeout(() => {
      ta.dispatchEvent(
        new KeyboardEvent("keydown", {
          key: "Enter",
          code: "Enter",
          bubbles: true,
        }),
      );
    }, 150);
  }, []);

  // Don't show if input doesn't start with /
  if (!inputValue.startsWith("/") || !overlayPos) return null;

  return createPortal(
    <div
      style={{
        position: "fixed",
        bottom: overlayPos.bottom,
        right: overlayPos.right,
        width: overlayPos.width,
        zIndex: 99999,
      }}
    >
      <SlashSkillsOverlay
        skills={skills}
        onSelect={handleSelect}
        inputValue={inputValue}
      />
    </div>,
    document.body,
  );
}
