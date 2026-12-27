/** Bàn phím đang dùng để gõ chữ hoặc chọn mục, không phải để điều khiển game. */
export const isTyping = (e: KeyboardEvent) => e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement;
