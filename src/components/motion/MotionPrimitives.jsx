'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer, staggerItem, cardHover, buttonTap } from './variants';

export function PanelFadeIn({ children, className = '', ...props }) {
  return (
    <motion.div initial="hidden" animate="visible" variants={fadeUp} className={className} {...props}>
      {children}
    </motion.div>
  );
}

export function PanelStagger({ children, className = '', ...props }) {
  return (
    <motion.div initial="hidden" animate="visible" variants={staggerContainer} className={className} {...props}>
      {children}
    </motion.div>
  );
}

export function PanelStaggerItem({ children, className = '', ...props }) {
  return (
    <motion.div variants={staggerItem} className={className} {...props}>
      {children}
    </motion.div>
  );
}

export function PanelCard({ children, className = '', ...props }) {
  return (
    <motion.div whileHover={cardHover} whileTap={buttonTap} className={className} {...props}>
      {children}
    </motion.div>
  );
}
