import { motion } from '../config/motion';
/** Whether this animation is switched on in src/config/motion.ts */
export const moves = (name: keyof typeof motion) => motion.all && motion[name];
export const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
