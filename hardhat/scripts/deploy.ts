import { ethers, upgrades } from "hardhat";

async function main() {
  const DomainVerifier = await ethers.getContractFactory("DomainVerifier");
  const contract = await upgrades.deployProxy(DomainVerifier, [], { initializer: "initialize" });
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log("✅ Contract deployed at:", address);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
