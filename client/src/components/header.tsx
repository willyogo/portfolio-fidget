import { Link } from "wouter";
import ThemeToggle from "@/components/theme-toggle";

export default function Header() {
  return (
    <header className="sticky top-0 z-50 bg-background shadow-sm">
      <div className="container mx-auto px-4 py-4 flex justify-end items-center">
        <ThemeToggle />
      </div>
    </header>
  );
}
