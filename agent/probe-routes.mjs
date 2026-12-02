// Probe Ubeswap V2 routes CELO -> USDT (read-only).
import { ethers } from 'ethers';
import { RPC_URL } from './config.js';

const ROUTER = '0xE3D8bd6Aed4F159bc8000a9cD47CffDb95F96121';
const FACTORY = '0x62d5b84bE28a183aBB507E125B384122D2C25fAE';
const WCELO = '0x471EcE3750Da237f93B8E339c536989b8978a438';
const CUSD = '0x765DE816845861e75A25fCA122bb6898B8B1282a';
const USDC = '0xcebA9300f2b948710d2653dD7B07f33A8B32118C';
const USDT = '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e';

const ROUTER_ABI = ['function getAmountsOut(uint amountIn, address[] memory path) view returns (uint[] memory amounts)'];
const FACTORY_ABI = ['function getPair(address tokenA, address tokenB) view returns (address pair)'];

const provider = new ethers.JsonRpcProvider(RPC_URL);
const router = new ethers.Contract(ROUTER, ROUTER_ABI, provider);
const factory = new ethers.Contract(FACTORY, FACTORY_ABI, provider);

const amountIn = ethers.parseEther('24.5');
const candidates = {
  'WCELO->cUSD->USDC->USDT': [WCELO, CUSD, USDC, USDT],
  'WCELO->cUSD->USDT': [WCELO, CUSD, USDT],
  'WCELO->USDT': [WCELO, USDT],
  'WCELO->USDC->USDT': [WCELO, USDC, USDT],
};
for (const [name, path] of Object.entries(candidates)) {
  let ok = true;
  for (let i = 0; i < path.length - 1; i++) {
    const pair = await factory.getPair(path[i], path[i + 1]);
    if (pair === ethers.ZeroAddress) { console.log(`${name}: MISSING pair hop ${i}`); ok = false; break; }
  }
  if (!ok) continue;
  try {
    const amounts = await router.getAmountsOut(amountIn, path);
    console.log(`${name}: -> ${Number(amounts[amounts.length - 1]) / 1e6} USDT`);
  } catch (e) {
    console.log(`${name}: getAmountsOut failed: ${e.message.slice(0, 120)}`);
  }
}
