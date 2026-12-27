/**
 * Mỗi pixel mặt đất mang một mã cho biết nó động đậy ra sao; chunkShader.ts đọc mã này để vẽ.
 * Mã được cất vào kênh alpha của ảnh ô trước khi gửi ra khỏi luồng nền.
 */

/** Từ 1 tới SWAY_MAX: thuộc về cây, con số là độ cao so với gốc; càng cao càng lay nhiều. */
export const SWAY_MAX = 120;
/** Cửa sổ, đèn: ban đêm vẫn sáng. */
export const LAMP_LIVE = 200;
export const LAVA_LIVE = 210;
/** Đất linh địa: có đốm linh khí bay lên. */
export const SPIRIT_LIVE = 220;
/** Sông và biển, cộng thêm 1 tới 6 là khoảng cách tới bờ, để vẽ bọt sóng. */
export const RIVER_LIVE = 230;
export const SEA_LIVE = 240;
/** Đứng yên. */
export const STILL = 255;
