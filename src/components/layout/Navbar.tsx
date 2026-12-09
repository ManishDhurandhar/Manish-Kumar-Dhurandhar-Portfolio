import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon, Menu, X } from "lucide-react";
import { cn } from "@/src/lib/utils";

const navLinks = [
  { name: "Home", href: "#home" },
  { name: "About", href: "#about" },
  { name: "Experience", href: "#experience" },
  { name: "Projects", href: "#projects" },
  { name: "Contact", href: "#contact" },
];

function CricketLogoIcon({ size = 19 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {/* Cricket Bat */}
      <path
        d="M17.6 2.6a1.1 1.1 0 0 1 1.55 0l1.45 1.45a1.1 1.1 0 0 1 0 1.55l-3.1 3.1-3-3 3.1-3.1Z"
        fill="currentColor"
        opacity="0.85"
      />
      <path
        d="M14.3 5.9 17.4 9l-1.35 2.2-6.75 6.75a2 2 0 0 1-2.83 0l-1.12-1.12a2 2 0 0 1 0-2.83l6.75-6.75 2.2-1.35Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M13.4 9.9 7.8 15.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      {/* Stitched Cricket Ball */}
      <circle
        cx="17.2"
        cy="17.4"
        r="3.8"
        fill="#f97316"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M15.1 15.3c1.2 1.1 3.1 3 4.2 4.2"
        stroke="#fff7ed"
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeDasharray="1.4 1.3"
      />
    </svg>
  );
}

export function Navbar({ theme, toggleTheme }: { theme: string; toggleTheme: () => void }) {
  const [activeSection, setActiveSection] = useState("home");
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
      
      // Active section tracking
      const sections = navLinks.map(link => link.href.replace("#", ""));
      const current = sections.find(section => {
        const elem = document.getElementById(section);
        if (elem) {
          const rect = elem.getBoundingClientRect();
          return rect.top <= 150 && rect.bottom >= 150;
        }
        return false;
      });
      if (current) setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const targetId = href.replace("#", "");
    const elem = document.getElementById(targetId);
    if (elem) {
      const offset = 80; // Offset for fixed navbar
      const elementPosition = elem.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth"
      });
      
      // Update hash without jump
      window.history.pushState(null, "", href);
      setIsOpen(false);
    }
  };

  const openCricketGame = () => {
    setIsOpen(false);
    window.dispatchEvent(new CustomEvent("open-cricket", { detail: { scope: "solo" } }));
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 px-6 py-4">
      <div className={cn(
        "max-w-7xl mx-auto rounded-full px-6 py-2 flex items-center justify-between transition-[background-color,border-color,box-shadow] duration-200 ease-out border border-transparent",
        scrolled 
          ? "glass-floating" 
          : "bg-transparent"
      )}>
        <motion.div 
          initial={{ opacity: 0, x: -12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="flex items-center gap-2"
        >
          <div className="w-3 h-3 bg-accent rounded-full shadow-[0_0_10px_rgba(249,115,22,0.5)]"></div>
          <span className="font-black tracking-tighter text-lg uppercase">Manish.</span>
        </motion.div>

        {/* Desktop Links */}
        <div className="hidden md:flex items-center gap-2">
          {navLinks.map((link) => {
            const isActive = activeSection === link.href.replace("#", "");
            return (
              <a
                key={link.name}
                href={link.href}
                onClick={(e) => scrollToSection(e, link.href)}
                className={cn(
                  "relative px-4 py-2 text-sm font-bold transition-colors duration-150 cursor-pointer rounded-full whitespace-nowrap shrink-0",
                  isActive ? "text-foreground" : "text-brand-muted hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activePill"
                    className="absolute inset-0 glass-pill rounded-full -z-10"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  />
                )}
                {link.name}
              </a>
            );
          })}
          <div className="w-px h-4 bg-foreground/10 mx-2" />
          <button
            type="button"
            onClick={openCricketGame}
            className="p-2 rounded-full hover:bg-foreground/10 transition-colors duration-150 cursor-pointer text-foreground"
            aria-label="Play Cricket"
            title="Play Cricket"
          >
            <CricketLogoIcon size={19} />
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-foreground/10 transition-colors duration-150 cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex items-center gap-1.5 md:hidden">
          <button
            type="button"
            onClick={openCricketGame}
            className="p-3 rounded-full hover:bg-foreground/10 transition-colors duration-150 relative z-50 cursor-pointer text-foreground"
            aria-label="Play Cricket"
            title="Play Cricket"
          >
            <CricketLogoIcon size={20} />
          </button>
          <button
            onClick={toggleTheme}
            className="p-3 rounded-full hover:bg-foreground/10 transition-colors duration-150 relative z-50 cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button 
            onClick={() => setIsOpen(!isOpen)} 
            className="p-3 relative z-50 rounded-full hover:bg-foreground/10 transition-colors duration-150"
            aria-label="Toggle menu"
          >
            {isOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      <AnimatePresence>
        {isOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsOpen(false)}
              className={cn(
                "fixed inset-0 z-40 md:hidden backdrop-blur-md",
                theme === "dark" ? "bg-black/55" : "bg-white/55"
              )}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: -12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -12 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="md:hidden mt-4 glass-floating rounded-3xl overflow-hidden relative z-50"
            >
            <div className="flex flex-col p-6 gap-4 relative z-50">
              {navLinks.map((link) => {
                const isActive = activeSection === link.href.replace("#", "");
                return (
                  <a
                    key={link.name}
                    href={link.href}
                    onClick={(e) => scrollToSection(e, link.href)}
                    className={cn(
                      "text-lg font-bold transition-colors duration-150 flex items-center justify-between",
                      isActive ? "text-accent" : "text-brand-muted"
                    )}
                  >
                    {link.name}
                    {isActive && <div className="w-1.5 h-1.5 rounded-full bg-accent" />}
                  </a>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  </nav>
);
}
