/**
 * Конфигурация платёжного шлюза.
 * Замените значение на реальный токен от вашей платёжной системы.
 */
export const PAYMENT_GATEWAY_TOKEN = "YOUR_PAYMENT_GATEWAY_TOKEN_HERE";

/** Валюта зафиксирована — только рубли */
export const CURRENCY = {
  code: "RUB",
  symbol: "₽",
  label: "Российский рубль",
};

/** Минимальная сумма доната в рублях */
export const MIN_AMOUNT = 10;

/** Быстрые пресеты сумм */
export const AMOUNT_PRESETS = [10, 20, 50, 100];

/** Максимальная длина сообщения */
export const MAX_MESSAGE_LENGTH = 200;

/** Ссылки на документы */
export const DOCUMENTS = {
  termsOfService: "/documents/terms.html",
  publicOffer: "/documents/offer.html",
};

/** Данные стримера (заглушка) */
export const STREAMER = {
  name: "Chivastream",
  avatar: "/img/IMG_4471.JPG",
  isOnline: true,
};
