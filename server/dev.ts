/** Chạy máy chủ tài khoản trên máy phát triển, với cơ sở dữ liệu riêng và đăng nhập thử. */
import { spawnSync } from 'node:child_process';

const wrangler = (...args: string[]) => {
  const { status } = spawnSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args, '-c', 'server/wrangler.jsonc'], { stdio: 'inherit' });
  if (status) process.exit(status);
};
wrangler('d1', 'migrations', 'apply', 'DB', '--local');
wrangler('dev', '--port', '8787', '--var', 'DEV_LOGIN:1', '--var', 'ALLOWED_ORIGINS:http://localhost:5173,http://[::1]:5173,http://localhost:5174,http://127.0.0.1:5174');
