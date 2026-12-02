// Step 1 (corrected): CELO -> cUSD via Ubeswap V2.
// On Celo, 0x471EcE3750Da237f93B8E339c536989b8978a438 is the CeloToken
// ERC20 whose balance mirrors the native CELO balance (verified:
// balanceOf(wallet) = 25.0). There is NO deposit()/wrap step and the
// deployed router has no swapExactCELOForTokens — approve the router
// for CeloToken, then swapExactTokensForTokens.
import 'dotenv/config';
import { ethers } from 'ethers';
import { RPC_URL } from './config.js';

const WALLET = '0x658c2904BcA6875183F6Faa5ED5A25eE75331Afd';
const ROUTER = '0xE3D8bd6Aed4F159bc8000a9cD47CffDb95F96121';
const CELOTOKEN = '0x471EcE3750Da237f93B8E339c536989b8978a438';
const CUSD = '0x765DE816845861e75A25fCA122bb6898B8B1282a';
const AMOUNT = '24.5'; // keep 0.5 CELO for gas

const ROUTER_ABI = [
  'function getAmountsOut(uint amountIn, address[] memory path) view returns (uint[] memory amounts)',
  'function swapExactTokensForTokens(uint amountIn, uint amountOutMin, address[] calldata path, address to, uint deadline) returns (uint[] memory amounts)',
];
const TOKEN_ABI = [
  'function approve(address spender, uint256 amount) returns (bool)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
];

const args = process.argv.slice(2);
const execute = args.includes('--execute');
const provider = new ethers.JsonRpcProvider(RPC_URL);
const amountIn = ethers.parseEther(AMOUNT);
const path = [CELOTOKEN, CUSD];

const router = new ethers.Contract(ROUTER, ROUTER_ABI, provider);
const amounts = await router.getAmountsOut(amountIn, path);
const out = amounts[amounts.length - 1];
console.log(`quote: ${AMOUNT} CELO -> ${Number(out) / 1e18} cUSD`);
console.log(`CeloToken balance: ${ethers.formatEther(await new ethers.Contract(CELOTOKEN, TOKEN_ABI, provider).balanceOf(WALLET))}`);
console.log(`cUSD balance: ${Number(await new ethers.Contract(CUSD, TOKEN_ABI, provider).balanceOf(WALLET)) / 1e18}`);
if (Number(out) / 1e18 < 1.05) throw new Error('quote too low, refusing');
if (!execute) {
  console.log('quote-only mode: no transaction sent. Re-run with --execute to swap.');
  process.exit(0);
}

const signer = new ethers.Wallet(process.env.AGENT_PRIVATE_KEY, provider);
if ((await signer.getAddress()).toLowerCase() !== WALLET.toLowerCase()) {
  throw new Error('AGENT_PRIVATE_KEY does not match the agent wallet');
}
const celoToken = new ethers.Contract(CELOTOKEN, TOKEN_ABI, signer);
const routerSigned = new ethers.Contract(ROUTER, ROUTER_ABI, signer);
const minOut = (out * 99n) / 100n;
const deadline = Math.floor(Date.now() / 1000) + 600;

const allowance = await celoToken.allowance(WALLET, ROUTER);
if (allowance < amountIn) {
  console.log('approving router for CeloToken...');
  const tx2 = await celoToken.approve(ROUTER, amountIn);
  console.log(`approve tx: ${tx2.hash} https://celoscan.io/tx/${tx2.hash}`);
  await tx2.wait();
} else console.log('allowance already sufficient');

console.log(`swapping CeloToken -> cUSD (minOut ${Number(minOut) / 1e18} cUSD)...`);
const tx3 = await routerSigned.swapExactTokensForTokens(amountIn, minOut, path, WALLET, deadline);
console.log(`swap tx: ${tx3.hash} https://celoscan.io/tx/${tx3.hash}`);
const receipt = await tx3.wait();
console.log(`swap confirmed block ${receipt.blockNumber}, status ${receipt.status}`);
console.log(`cUSD balance after: ${Number(await new ethers.Contract(CUSD, TOKEN_ABI, provider).balanceOf(WALLET)) / 1e18}`);
console.log(`CeloToken balance after: ${ethers.formatEther(await new ethers.Contract(CELOTOKEN, TOKEN_ABI, provider).balanceOf(WALLET))}`);
console.log(`CELO balance after: ${ethers.formatEther(await provider.getBalance(WALLET))}`);
