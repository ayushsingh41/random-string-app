import React from "react";
import RandomStringGenerator from "./components/RandomStringGenerator";

export default function App() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">
        <RandomStringGenerator />
        <footer className="text-center text-sm text-gray-500 mt-6">
          Built with React • Demonstrates useState, useCallback & useEffect
        </footer>
      </div>
    </div>
  );
}
