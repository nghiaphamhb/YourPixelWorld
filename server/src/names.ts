/** Lọc cái tên người chơi khắc lên Thiên Khung Bảng, vì ai cũng đọc được nó. */
const MOST_LETTERS = 20;

/** Từ tục, chỉ bắt khi đứng riêng thành một chữ: "Đĩnh" hay "Cặn" thì không sao. */
const RUDE_WORDS = new Set(['lồn', 'loz', 'cặc', 'cak', 'buồi', 'địt', 'djt', 'đụ', 'đéo', 'đĩ', 'điếm', 'đít', 'cứt', 'dâm', 'đm', 'đmm', 'dkm', 'đkm', 'vcl', 'vkl', 'vcc', 'clgt', 'shit', 'sex', 'dick', 'cock', 'pussy', 'porn', 'rape', 'nazi']);
/** Bắt cả khi viết dính hoặc viết rời từng chữ. */
const RUDE_PARTS = ['fuck', 'bitch', 'nigger', 'nigga', 'cunt', 'hitler', 'địtmẹ', 'địtcon', 'đụmá', 'đụmẹ', 'đcmm', 'ditme', 'ditcon', 'vãilồn', 'concặc', 'mặtlồn', 'chóđẻ', 'hiếpdâm', 'đồđĩ'];

export function readName(sent: string): { name: string } | { why: string } {
  // Bỏ ký tự vô hình và ký tự đảo chiều chữ, kẻo một cái tên làm rối cả bảng.
  const name = sent.normalize('NFC').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  if (!name) return { why: 'Hãy điền tên muốn khắc' };
  if (name.length > MOST_LETTERS) return { why: `Tên dài tối đa ${MOST_LETTERS} ký tự` };
  // Không nhận dấu chấm, gạch chéo nên cũng không viết được đường link.
  if (!/^[\p{L}\p{N}\p{M} '’-]+$/u.test(name) || !/[\p{L}\p{N}]/u.test(name) || /\p{M}{2}/u.test(name)) return { why: 'Tên chỉ gồm chữ, số, dấu cách và dấu gạch nối' };
  const words = name.toLowerCase().split(/[ '’-]+/);
  const joined = words.join('');
  if (words.some((w) => RUDE_WORDS.has(w)) || RUDE_PARTS.some((p) => joined.includes(p))) return { why: 'Tên này có từ không khắc lên bảng được' };
  return { name };
}
