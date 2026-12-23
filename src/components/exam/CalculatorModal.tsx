"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface CalculatorModalProps {
  open: boolean;
  onClose: () => void;
}

export default function CalculatorModal({ open, onClose }: CalculatorModalProps) {
  const [display, setDisplay] = useState("0");
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [resetNext, setResetNext] = useState(false);

  if (!open) return null;

  function inputDigit(digit: string) {
    if (resetNext) {
      setDisplay(digit === "." ? "0." : digit);
      setResetNext(false);
      return;
    }
    if (digit === "." && display.includes(".")) return;
    setDisplay(display === "0" && digit !== "." ? digit : display + digit);
  }

  function applyOp(nextOp: string) {
    const current = parseFloat(display);
    if (prevValue !== null && operator && !resetNext) {
      const result = compute(prevValue, current, operator);
      setDisplay(String(result));
      setPrevValue(result);
    } else {
      setPrevValue(current);
    }
    setOperator(nextOp);
    setResetNext(true);
  }

  function compute(a: number, b: number, op: string): number {
    let res = b;
    if (op === "+") res = a + b;
    else if (op === "-") res = a - b;
    else if (op === "*") res = a * b;
    else if (op === "/") res = b === 0 ? 0 : a / b;
    return Math.round(res * 1e10) / 1e10;
  }

  function handleEquals() {
    if (prevValue === null || !operator) return;
    const result = compute(prevValue, parseFloat(display), operator);
    setDisplay(String(result));
    setPrevValue(null);
    setOperator(null);
    setResetNext(true);
  }

  function handleClear() {
    setDisplay("0");
    setPrevValue(null);
    setOperator(null);
    setResetNext(false);
  }

  const buttons = [
    ["7", "8", "9", "/"],
    ["4", "5", "6", "*"],
    ["1", "2", "3", "-"],
    ["0", ".", "=", "+"],
  ];

  return (
    <div className="fixed bottom-16 right-6 z-50 w-64 bg-white rounded-xl border border-slate-300 shadow-2xl overflow-hidden">
      <div className="bg-slate-800 text-white px-3.5 py-2 flex items-center justify-between text-xs font-semibold">
        <span>Calculator</span>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-3 bg-slate-100">
        <div className="bg-white border border-slate-300 rounded px-3 py-2 text-right font-mono text-lg font-semibold text-slate-900 truncate mb-2.5">
          {display}
        </div>
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            onClick={handleClear}
            className="col-span-2 rounded bg-rose-100 hover:bg-rose-200 text-rose-800 py-2 text-xs font-bold cursor-pointer"
          >
            AC
          </button>
          <button
            type="button"
            onClick={() =>
              setDisplay(display.length > 1 ? display.slice(0, -1) : "0")
            }
            className="col-span-2 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 py-2 text-xs font-bold cursor-pointer"
          >
            DEL
          </button>
          {buttons.flat().map((btn) => (
            <button
              key={btn}
              type="button"
              onClick={() => {
                if (btn === "=") handleEquals();
                else if (["+", "-", "*", "/"].includes(btn)) applyOp(btn);
                else inputDigit(btn);
              }}
              className={`rounded py-2.5 text-sm font-semibold cursor-pointer transition ${
                ["+", "-", "*", "/"].includes(btn)
                  ? "bg-sky-100 hover:bg-sky-200 text-sky-900"
                  : btn === "="
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-white hover:bg-slate-200 text-slate-800 border border-slate-200"
              }`}
            >
              {btn}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
