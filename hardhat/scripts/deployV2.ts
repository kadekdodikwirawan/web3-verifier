// scripts/deployV2.ts
import { ethers, upgrades } from "hardhat";

async function main() {
  // const proxyAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; // localhost address of the proxy contract
  const proxyAddress = "0xd3062bb2d83154F0969ABeC29b66D95632d5dE06"; // Sepolia address of the proxy contract

  const DomainVerifierV2 = await ethers.getContractFactory("DomainVerifierV2");
  const upgraded = await upgrades.upgradeProxy(proxyAddress, DomainVerifierV2);

  console.log("✅ Contract upgraded. Proxy still at:", await upgraded.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
