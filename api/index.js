import { obterAppVercel } from '../server/vercel.ts';

export default async function handler(req, res) {
  const app = await obterAppVercel();
  return app(req, res);
}
