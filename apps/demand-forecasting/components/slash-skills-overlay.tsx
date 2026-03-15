import { useState, useEffect, useRef, useCallback } from "react";
import {
  Package, TrendingUp, AlertTriangle, Search, ShoppingCart,
  BarChart3, ShieldAlert, FileText, Zap, Settings,
} from "lucide-react";
import type { ReactNode } from "react";

export interface Skill {
  id: string;
  name: string;
  command: string;
  icon: string;
  description: string;
}

const SKILL_ICONS: Record<string, ReactNode> = {
  Package: <Package size={16} />,
  TrendingUp: <TrendingUp size={16} />,
  AlertTriangle: <AlertTriangle size={16} />,
  Search: <Search size={16} />,
  ShoppingCart: <ShoppingCart size={16} />,
  BarChart3: <BarChart3 size={16} />,
  ShieldAlert: <ShieldAlert size={16} />,
  FileText: <FileText size={16} />,
};

interface SlashSkillsOverlayProps {
  skills: Skill[];
  onSelect: (skill: Skill) => void;
  inputRef?: React.RefObject<HTMLTextAreaElement | null>;
  inputValue: string;
}

export function SlashSkillsOverlay({
  skills,
  onSelect,
  inputRef,
  inputValue,
}: SlashSkillsOverlayProps) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const menuRef = useRef<HTMLDivElement>(null);

  // Detect "/" in input value
  useEffect(() => {
    if (inputValue === "/") {
      setOpen(true);
      setFilter("");
      setSelectedIdx(0);
    } else if (inputValue.startsWith("/")) {
      setOpen(true);
      setFilter(inputValue.slice(1));
      setSelectedIdx(0);
    } else {
      setOpen(false);
      setFilter("");
    }
  }, [inputValue]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;

    const handler = (e: KeyboardEvent) => {
      const f = skills.filter(
        (s) =>
          s.name.toLowerCase().includes(filter.toLowerCase()) ||
          s.command.toLowerCase().includes(filter.toLowerCase()) ||
          s.description.toLowerCase().includes(filter.toLowerCase())
      );

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIdx((i) => Math.min(i + 1, f.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIdx((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && f.length > 0) {
        e.preventDefault();
        e.stopPropagation();
        if (f[selectedIdx]) {
          onSelect(f[selectedIdx]);
        }
        setOpen(false);
        setFilter("");
      } else if (e.key === "Escape") {
        setOpen(false);
        setFilter("");
      }
    };

    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [open, filter, selectedIdx, skills, onSelect]);

  // Scroll active item into view
  useEffect(() => {
    if (open && menuRef.current) {
      const el = menuRef.current.children[selectedIdx] as HTMLElement;
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [selectedIdx, open]);

  const filtered = skills.filter(
    (s) =>
      s.name.toLowerCase().includes(filter.toLowerCase()) ||
      s.command.toLowerCase().includes(filter.toLowerCase()) ||
      s.description.toLowerCase().includes(filter.toLowerCase())
  );

  if (!open || filtered.length === 0) return null;

  return (
    <div
      className="absolute bottom-full left-0 right-0 mb-2 z-50 max-h-[360px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl"
    >
      <div className="flex items-center gap-2 border-b border-gray-100 px-3 py-2">
        <Zap size={14} className="text-primary" />
        <span className="text-xs font-semibold text-gray-700">Skills</span>
        <span className="text-[10px] text-gray-400 ml-auto">
          {filter ? `/${filter}` : "Type to filter"}
        </span>
      </div>

      <div ref={menuRef} className="overflow-y-auto max-h-[310px] py-1">
        {filtered.map((skill, i) => (
          <button
            key={skill.id}
            onClick={() => {
              onSelect(skill);
              setOpen(false);
              setFilter("");
            }}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition-colors ${
              i === selectedIdx ? "bg-blue-50" : "hover:bg-gray-50"
            }`}
          >
            <span
              className={`shrink-0 p-1.5 rounded-lg ${
                i === selectedIdx ? "text-primary bg-blue-100" : "text-gray-400 bg-gray-100"
              }`}
            >
              {SKILL_ICONS[skill.icon] || <Settings size={16} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  className={`text-sm font-medium ${
                    i === selectedIdx ? "text-primary" : "text-gray-800"
                  }`}
                >
                  {skill.name}
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {skill.command}
                </span>
              </div>
              <p className="text-xs text-gray-500 leading-snug truncate">
                {skill.description}
              </p>
            </div>
          </button>
        ))}
        {filtered.length === 0 && (
          <p className="px-3 py-4 text-xs text-gray-400 text-center">
            No skills match &ldquo;/{filter}&rdquo;
          </p>
        )}
      </div>
    </div>
  );
}
