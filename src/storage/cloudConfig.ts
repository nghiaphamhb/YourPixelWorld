/** Nơi đặt máy chủ tài khoản. Để trống một trong hai thì bản đăng không có phần đăng nhập. */
const local = import.meta.env.DEV ? 'http://localhost:8787' : '';
export const API_URL: string = import.meta.env.VITE_API_URL || local;
export const GOOGLE_CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
export const HAS_ACCOUNTS = API_URL !== '' && (GOOGLE_CLIENT_ID !== '' || import.meta.env.DEV);
