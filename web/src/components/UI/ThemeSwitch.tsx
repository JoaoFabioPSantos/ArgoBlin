// src/components/UI/ThemeSwitch.jsx
import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import './ThemeSwitch.css';

export default function ThemeSwitch() {
  // Verifica se o usuário já tem uma preferência salva ou usa o padrão do sistema
  const [isDark, setIsDark] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) return savedTheme === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    const body = document.body;
    if (isDark) {
      body.classList.add('dark');
      body.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } else {
      body.classList.add('light');
      body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDark]);

  return (
    <button 
      className="theme-switch-btn" 
      onClick={() => setIsDark(!isDark)}
      aria-label="Alternar tema visual"
    >
      <div className={`switch-icon-wrapper ${isDark ? 'is-dark' : 'is-light'}`}>
        {isDark ? (
          <Moon size={16} className="icon-moon" />
        ) : (
          <Sun size={16} className="icon-sun" />
        )}
      </div>
    </button>
  );
}