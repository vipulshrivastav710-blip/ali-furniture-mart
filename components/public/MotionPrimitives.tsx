"use client";

import React from "react";
import { motion } from "framer-motion";

export const ATELIER_EASE = [0.22, 1, 0.36, 1] as const;

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}

export function AtelierReveal({
  children,
  className = "",
  delay = 0,
  y = 24,
}: RevealProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.72, delay, ease: ATELIER_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface GoldLineProps {
  className?: string;
  delay?: number;
  align?: "left" | "center";
}

export function GoldRuleDraw({
  className = "",
  delay = 0.1,
  align = "left",
}: GoldLineProps) {
  return (
    <motion.div
      initial={{ scaleX: 0, opacity: 0 }}
      whileInView={{ scaleX: 1, opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.85, delay, ease: ATELIER_EASE }}
      style={{ transformOrigin: align === "center" ? "center" : "left" }}
      className={`${align === "center" ? "gold-rule" : "gold-rule-left"} ${className}`}
    />
  );
}
