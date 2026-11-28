export const MOTION_TIMING = {
  micro: 0.16,
  standard: 0.24,
  reveal: 0.32,
  stagger: 0.05,
  distance: 12,
  ease: [0.22, 1, 0.36, 1],
};

export const fadeIn = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_TIMING.standard, ease: MOTION_TIMING.ease },
  },
};

export const fadeUp = {
  hidden: { opacity: 0, y: MOTION_TIMING.distance },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_TIMING.reveal, ease: MOTION_TIMING.ease },
  },
};

export const fadeDown = {
  hidden: { opacity: 0, y: -MOTION_TIMING.distance },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: MOTION_TIMING.standard, ease: MOTION_TIMING.ease },
  },
};

export const slideLeft = {
  hidden: { opacity: 0, x: 18 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: MOTION_TIMING.reveal, ease: MOTION_TIMING.ease },
  },
};

export const slideRight = {
  hidden: { opacity: 0, x: -18 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: MOTION_TIMING.reveal, ease: MOTION_TIMING.ease },
  },
};

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.97 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: MOTION_TIMING.standard, ease: MOTION_TIMING.ease },
  },
};

export const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: MOTION_TIMING.stagger,
      delayChildren: 0.02,
    },
  },
};

export const staggerItem = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.28, ease: MOTION_TIMING.ease },
  },
};

export const pageTransition = {
  initial: { opacity: 0, y: 6 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.2, ease: MOTION_TIMING.ease } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.14, ease: MOTION_TIMING.ease } },
};

export const modalTransition = {
  initial: { opacity: 0, scale: 0.96, y: 8 },
  animate: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: MOTION_TIMING.ease } },
  exit: { opacity: 0, scale: 0.97, y: 4, transition: { duration: 0.15, ease: MOTION_TIMING.ease } },
};

export const dropdownTransition = {
  initial: { opacity: 0, y: -4, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.16, ease: MOTION_TIMING.ease } },
  exit: { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12, ease: MOTION_TIMING.ease } },
};

export const cardHover = {
  y: -2,
  transition: { duration: MOTION_TIMING.micro, ease: MOTION_TIMING.ease },
};

export const buttonTap = {
  scale: 0.98,
  transition: { duration: 0.1 },
};
