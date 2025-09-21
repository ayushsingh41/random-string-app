import React, { useState, useCallback, useEffect, useRef } from "react";

/*
Features:
- choose length
- toggle charset options: letters, numbers, symbols
- custom characters
- generate, auto-generate (interval), copy, history persisted to localStorage
- uses useState, useCallback, useEffect
*/

const DEFAULT_LENGTH = 12;
const STORAGE_KEY = "rs_history_v1";

const charSets = {
  letters: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,<.>/?|\\`~"
};

export default function RandomStringGenerator() {
  // useState: component state
  const [length, setLength] = useState(DEFAULT_LENGTH);
  const [useLetters, setUseLetters] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(false);
  const [customChars, setCustomChars] = useState("");
  const [result, setResult] = useState("");
  const [history, setHistory] = useState([]); // array of {value,timestamp}
  const [auto, setAuto] = useState(false);
  const [intervalMs, setIntervalMs] = useState(3000);
  const [statusMsg, setStatusMsg] = useState("");

  // ref to store interval id so we can clear it in useEffect cleanup
  const intervalRef = useRef(null);

  // build the active charset (memoized with useCallback to avoid rebuilding too often)
  const buildCharset = useCallback(() => {
    let s = "";
    if (useLetters) s += charSets.letters;
    if (useNumbers) s += charSets.numbers;
    if (useSymbols) s += charSets.symbols;
    if (customChars && customChars.trim()) s += customChars;
    return s;
  }, [useLetters, useNumbers, useSymbols, customChars]);

  // generate a random string using the charset
  const generate = useCallback(() => {
    const charset = buildCharset();
    if (!charset) {
      setStatusMsg("Pick at least one character set or add custom characters.");
      return "";
    }
    setStatusMsg("");
    // simple secure-ish generator using crypto when available
    let out = "";
    try {
      // prefer crypto.getRandomValues when available
      if (typeof window !== "undefined" && window.crypto && window.crypto.getRandomValues) {
        const randomValues = new Uint32Array(length);
        window.crypto.getRandomValues(randomValues);
        for (let i = 0; i < length; i++) {
          const idx = randomValues[i] % charset.length;
          out += charset.charAt(idx);
        }
      } else {
        // fallback to Math.random
        for (let i = 0; i < length; i++) {
          out += charset.charAt(Math.floor(Math.random() * charset.length));
        }
      }
    } catch (e) {
      // fallback
      for (let i = 0; i < length; i++) {
        out += charset.charAt(Math.floor(Math.random() * charset.length));
      }
    }

    // update result + history
    const entry = { value: out, ts: Date.now() };
    setResult(out);
    setHistory(prev => {
      const next = [entry, ...prev].slice(0, 50); // keep last 50
      return next;
    });

    // show small ephemeral message
    setStatusMsg("Generated ✓");
    setTimeout(() => setStatusMsg(""), 900);

    return out;
  }, [buildCharset, length]);

  // useEffect: load history from localStorage once on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setHistory(parsed);
      }
    } catch (e) {
      // ignore parse errors
    }
  }, []);

  // useEffect: save history to localStorage when it changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
    } catch (e) {
      // ignore
    }
  }, [history]);

  // useEffect: auto-generation interval when `auto` is enabled
  useEffect(() => {
    // clear previous interval
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (auto) {
      // create new interval
      intervalRef.current = setInterval(() => {
        generate();
      }, Math.max(500, intervalMs)); // enforce min 500ms
    }

    // cleanup function
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [auto, intervalMs, generate]);

  // copy-to-clipboard helper
  const handleCopy = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setStatusMsg("Copied to clipboard ✓");
      setTimeout(() => setStatusMsg(""), 1200);
    } catch (e) {
      setStatusMsg("Copy failed");
      setTimeout(() => setStatusMsg(""), 1200);
    }
  }, [result]);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }, []);

  // shuffle current result
  const shuffleResult = useCallback(() => {
    if (!result) return;
    const arr = result.split("");
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const shuffled = arr.join("");
    setResult(shuffled);
    setHistory(prev => [{ value: shuffled, ts: Date.now() }, ...prev].slice(0, 50));
    setStatusMsg("Shuffled ✓");
    setTimeout(() => setStatusMsg(""), 800);
  }, [result]);

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-bold text-indigo-600">Random String Generator</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create secure-looking random strings. Demonstrates <code>useState</code>, <code>useCallback</code>, and <code>useEffect</code>.
          </p>
        </div>

        <div className="text-right">
          <div className="text-sm text-gray-600">Status</div>
          <div className="mt-1 font-medium text-sm text-green-600">{statusMsg || "Ready"}</div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Length: {length}</label>
          <input
            type="range"
            min={4}
            max={64}
            value={length}
            onChange={e => setLength(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex gap-2 mt-1">
            <button onClick={() => setLength(8)} className="px-3 py-1 bg-gray-100 rounded">8</button>
            <button onClick={() => setLength(12)} className="px-3 py-1 bg-gray-100 rounded">12</button>
            <button onClick={() => setLength(24)} className="px-3 py-1 bg-gray-100 rounded">24</button>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Character sets</label>
          <div className="flex flex-wrap gap-2">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={useLetters} onChange={() => setUseLetters(v => !v)} />
              <span className="text-sm">Letters</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={useNumbers} onChange={() => setUseNumbers(v => !v)} />
              <span className="text-sm">Numbers</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={useSymbols} onChange={() => setUseSymbols(v => !v)} />
              <span className="text-sm">Symbols</span>
            </label>
          </div>

          <div>
            <label className="text-sm font-medium">Custom characters</label>
            <input
              placeholder="e.g. _-+@"
              value={customChars}
              onChange={e => setCustomChars(e.target.value)}
              className="w-full mt-1 border px-3 py-2 rounded"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium">Auto-generate</label>
          <div className="flex items-center gap-3">
            <input type="checkbox" checked={auto} onChange={() => setAuto(v => !v)} />
            <span className="text-sm text-gray-600">{auto ? "On" : "Off"}</span>
          </div>
          <div>
            <label className="text-sm">Interval (ms)</label>
            <input
              type="number"
              value={intervalMs}
              onChange={e => setIntervalMs(Number(e.target.value))}
              className="w-full mt-1 border px-3 py-2 rounded"
            />
            <div className="text-xs text-gray-500 mt-1">Min 500 ms recommended</div>
          </div>

          <div className="flex gap-2 mt-2">
            <button onClick={generate} className="bg-indigo-600 text-white px-4 py-2 rounded-lg">Generate</button>
            <button onClick={shuffleResult} className="px-4 py-2 border rounded-lg">Shuffle</button>
            <button onClick={handleCopy} className="px-4 py-2 border rounded-lg">Copy</button>
          </div>
        </div>
      </div>

      {/* Result */}
      <div className="mb-4">
        <label className="text-sm font-medium">Result</label>
        <div className="mt-2 bg-gray-50 border rounded p-3 min-h-[48px]">
          <div className="flex items-start justify-between gap-4">
            <pre className="whitespace-pre-wrap break-words text-lg font-mono">{result || <span className="text-gray-400">No result yet — press Generate</span>}</pre>
            <div className="text-xs text-gray-500">{result ? `${result.length} chars` : ""}</div>
          </div>
        </div>
      </div>

      {/* History */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-medium text-gray-700">History</h3>
          <div className="flex gap-2 items-center">
            <button onClick={handleClearHistory} className="text-xs px-3 py-1 border rounded">Clear</button>
            <span className="text-xs text-gray-400">{history.length} saved</span>
          </div>
        </div>

        <div className="max-h-48 overflow-auto border rounded p-2 bg-white">
          {history.length === 0 ? (
            <div className="text-gray-400 text-sm">No history yet.</div>
          ) : (
            <ul className="space-y-2">
              {history.map((h, idx) => (
                <li key={h.ts} className="flex items-center justify-between gap-2">
                  <div className="text-sm font-mono break-all">{h.value}</div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => { navigator.clipboard.writeText(h.value); setStatusMsg("Copied"); setTimeout(()=>setStatusMsg(""),900); }} className="text-xs px-2 py-1 bg-indigo-50 text-indigo-700 rounded">Copy</button>
                    <button onClick={() => { setResult(h.value); setStatusMsg("Loaded"); setTimeout(()=>setStatusMsg(""),900); }} className="text-xs px-2 py-1 border rounded">Load</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
