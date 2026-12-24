import './figure-series.css';

// Categorical diagrams use the same series roles, preserving each authored
// dark/print color when the light figure variables are not in scope.
export function series(role,dark){return `var(--figure-series-${role}, ${dark})`;}
export const figureSurface=dark=>`var(--figure-surface, ${dark})`;
