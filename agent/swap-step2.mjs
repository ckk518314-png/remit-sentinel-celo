// Step 2: cUSD -> USDT via Uniswap V3 (fee=100 pool
// 0x5dC631aD6C26BEA1a59fBF2C2680CF3df43d249f, quoted 2026-12-02).
// SwapRouter02 0x5615CDAb10dc425a742d643d949a7F474C01abc4,
// QuoterV2 0x82825d0554fA07f7FC52Ab63c961F330fdEFa8E8.
import 'dotenv/config';
import { ethers } from 'ethers';
import { RPC_URL } from './config.js';

const WALLET = '0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd';
const ROUTER02 = '0x5615CDAb10dc425a742d643d949a7F474C01abc4';
const QUOTER_V2 = '0x82825d0554fA07f7FC52Ab63c961F330fdEFa8E8';
const CUSD = '0x765DE816845861e75A25fCA122bb6898B8B1282a';
const USDT = '0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e';
const FEE = 100;

const QUOTER_ABI = [
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96) params) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
];
const ROUTER_ABI = [
  'function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96) params) payable returns (uint256 amountOut)',
];
const TOKEN_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

const args = process.argv.slice(2);
const execute = args.includes('--execute');
const provider = new ethers.JsonRpcProvider(RPC_URL);
const cusd = new ethers.Contract(CUSD, TOKEN_ABI, provider);
const usdt = new ethers.Contract(USDT, TOKEN_ABI, provider);

const amountIn = await cusd.balanceOf(WALLET);
console.log(`cUSD balance: ${Number(amountIn) / 1e18}`);
console.log(`USDT balance: ${Number(await usdt.balanceOf(WALLET)) / 1e6}`);
console.log(`CELO balance: ${ethers.formatEther(await provider.getBalance(WALLET))}`);
if (amountIn === 0n) throw new Error('no cUSD to swap');

const quoter = new ethers.Contract(QUOTER_V2, QUOTER_ABI, provider);
const [quotedOut] = await quoter.quoteExactInputSingle.staticCall({
  tokenIn: CUSD, tokenOut: USDT, amountIn, fee: FEE, sqrtPriceLimitX96: 0,
});
console.log(`quote: ${Number(amountIn) / 1e18} cUSD -> ${Number(quotedOut) / 1e6} USDT (Uniswap V3 fee=100)`);
if (Number(quotedOut) / 1e6 < 1.05) throw new Error('quote too low, refusing');
if (!execute) {
  console.log('quote-only mode: no transaction sent. Re-run with --execute to swap.');
  process.exit(0);
}

const signer = new ethers.Wallet(process.env.AGENT_PRIVATE_KEY, provider);
if ((await signer.getAddress()).toLowerCase() !== WALLET.toLowerCase()) {
  throw new Error('AGENT_PRIVATE_KEY does not match the agent wallet');
}
const cusdSigned = new ethers.Contract(CUSD, TOKEN_ABI, signer);
const routerSigned = new ethers.Contract(ROUTER02, ROUTER_ABI, signer);
const minOut = (quotedOut * 99n) / 100n;
// NOTE: sqrtPriceLimitX96=0 is NOT "no limit" in the router — the pool
// requires a real bound. cUSD is token1, USDT is token0, so this is a
// oneForZero=false swap: the limit must be MAX_SQRT_RATIO-1.
// (Passing 0 reverts the pool with no data — the bug in the first tries.)
const MAX_SQRT_RATIO = 146144670348521010328727305805553903790387n;
const sqrtPriceLimitX96 = MAX_SQRT_RATIO - 1n;

const allowance = await cusdSigned.allowance(WALLET, ROUTER02);
if (allowance < amountIn) {
  console.log('approving SwapRouter02 for cUSD...');
  const tx1 = await cusdSigned.approve(ROUTER02, amountIn);
  console.log(`approve tx: ${tx1.hash} https://celoscan.io/tx/${tx1.hash}`);
  await tx1.wait();
} else console.log('allowance already sufficient');

console.log(`swapping cUSD -> USDT (minOut ${Number(minOut) / 1e6} USDT)...`);
const tx2 = await routerSigned.exactInputSingle({
  tokenIn: CUSD, tokenOut: USDT, fee: FEE, recipient: WALLET,
  amountIn, amountOutMinimum: minOut, sqrtPriceLimitX96,
});
console.log(`swap tx: ${tx2.hash} https://celoscan.io/tx/${tx2.hash}`);
const receipt = await tx2.wait();
console.log(`swap confirmed block ${receipt.blockNumber}, status ${receipt.status}`);
console.log(`USDT balance after: ${Number(await usdt.balanceOf(WALLET)) / 1e6}`);
console.log(`cUSD balance after: ${Number(await cusd.balanceOf(WALLET)) / 1e18}`);
console.log(`CELO balance after: ${ethers.formatEther(await provider.getBalance(WALLET))}`);
