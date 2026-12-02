// Probe Ubeswap V3 quotes CELO -> USDT / cUSD (read-only).
import { ethers } from 'ethers';
import { RPC_URL } from './config.js';

const QUOTER = '0xA8864a18Fab1ED233Ce1921F329A6A92DBccA56f';
const WCELO = '0x471EcE3750Da237f93B8E339c536989b8978a438';
const CUSD = '0x765DE816845861e75A25fCA122bb6898B8B1282a';
const USDT = '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e';

const QUOTER_ABI = [
  'function quoteExactInputSingle(address tokenIn, address tokenOut, uint24 fee, uint256 amountIn, uint160 sqrtPriceLimitX96) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
];
const provider = new ethers.JsonRpcProvider(RPC_URL);
const quoter = new ethers.Contract(QUOTER, QUOTER_ABI, provider);
const amountIn = ethers.parseEther('24.5');

for (const [label, tokenIn, tokenOut] of [
  ['WCELO->USDT', WCELO, USDT],
  ['WCELO->cUSD', WCELO, CUSD],
]) {
  for (const fee of [100, 500, 3000, 10000]) {
    try {
      const [out] = await quoter.quoteExactInputSingle.staticCall(tokenIn, tokenOut, fee, amountIn, 0);
      const dec = tokenOut === USDT ? 6 : 18;
      console.log(`${label} fee=${fee}: -> ${Number(out) / 10 ** dec}`);
    } catch (e) {
      console.log(`${label} fee=${fee}: no pool / failed (${e.message.slice(0, 80)})`);
    }
  }
}
