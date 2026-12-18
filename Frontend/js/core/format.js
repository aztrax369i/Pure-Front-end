import { CONFIG } from "../config.js";

const money = new Intl.NumberFormat(CONFIG.LOCALE, {
  style: "currency",
  currency: CONFIG.CURRENCY,
});

export const formatMoney = (amount) => money.format(Number(amount) || 0);

// Precio con moneda visible
export const formatMXN = (amount) => `${formatMoney(amount)} MXN`;

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
