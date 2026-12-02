// Probe Uniswap V3 pools + quotes on Celo (read-only).
import { ethers } from 'ethers';
import { RPC_URL } from './config.js';

const FACTORY = '0xAfE208a311B21f13EF87E33A90049fC17A7acDEc';
const QUOTER_V2 = '0x82825d0554fA07f7FC52Ab63c961F330fdEFa8E8';
const WCELO = '0x471EcE3750Da237f93B8E339c536989b8978a438';
const CUSD = '0x765DE816845861e75A25fCA122bb6898B8B1282a';
const USDC = '0xcebA9300f2b948710d2653dD7B07f33A8B32118C';
const USDT = '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e';

const FACTORY_ABI = ['function getPool(address tokenA, address tokenB, uint24 fee) view returns (address pool)'];
const QUOTER_ABI = [
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
];
const POOL_ABI = ['function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, uint8 feeProtocol, bool unlocked)'];

const provider = new ethers.JsonRpcProvider(RPC_URL);
const factory = new ethers.Contract(FACTORY, FACTORY_ABI, provider);
const quoter = new ethers.Contract(QUOTER_V2, QUOTER_ABI, provider);
const amountIn = ethers.parseEther('24.5');

for (const [label, a, b, dec] of [
  ['WCELO->USDT', WCELO, USDT, 6],
  ['WCELO->cUSD', WCELO, CUSD, 18],
  ['cUSD->USDT', CUSD, USDT, 6],
  ['USDC->USDT', USDC, USDT, 6],
  ['cUSD->USDC', CUSD, USDC, 6],
]) {
  for (const fee of [100, 500, 3000, 10000]) {
    const pool = await factory.getPool(a, b, fee);
    if (pool === ethers.ZeroAddress) continue;
    const poolC = new ethers.Contract(pool, POOL_ABI, provider);
    let unlocked = '?';
    try { unlocked = (await poolC.slot0()).unlocked; } catch { /* ignore */ }
    try {
      const [out] = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: a, tokenOut: b, amountIn, fee, sqrtPriceLimitX96: 0,
      });
      console.log(`${label} fee=${fee} pool=${pool} unlocked=${unlocked} -> ${Number(out) / 10 ** dec}`);
    } catch (e) {
      console.log(`${label} fee=${fee} pool=${pool} unlocked=${unlocked} quote failed: ${e.message.slice(0, 90)}`);
    }
  }
}
console.log('done');
