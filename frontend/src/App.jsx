import { use, useEffect, useState } from "react";
import { ethers } from "ethers";
import { extractEvmError } from "./utils/utils";
import '@fortawesome/fontawesome-free/css/all.min.css';
import { abi } from "./utils/abi";

const CONTRACT_ADDRESS = "0xd3062bb2d83154F0969ABeC29b66D95632d5dE06"; // Sepolia address for testing
// const CONTRACT_ADDRESS = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512"; //Localhost address for testing
const CONTRACT_ABI = abi.abi;

export default function App() {
  const [walletAddress, setWalletAddress] = useState("");
  const [domain, setDomain] = useState("");
  const [status, setStatus] = useState("");
  const [signedMessage, setSignedMessage] = useState("");
  const [verifiedDomains, setVerifiedDomains] = useState([]);
  const [showWalletTooltip, setShowWalletTooltip] = useState(false);
  const [networkName, setNetworkName] = useState("");

  const connectWallet = async (showWallet = false) => {
    if (showWallet) {
      setShowWalletTooltip(!showWalletTooltip);
    }
    const metamask_deep_link = "https://metamask.app.link/dapp/web3-verifier.netlify.app";
    if (!window.ethereum) return setStatus(`❌ Please use <a class="text-blue-600 hover:underline" href="${metamask_deep_link}" target="_blank">MetaMask</a> or another Ethereum wallet and connect it.`);
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    setWalletAddress(address);
  };

  const getDomainOwner = async (domain) => {
    if (!domain) {
      setStatus("");
      return;
    }
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
      const owner = await contract.getDomainOwner(domain);
      if (owner === ethers.ZeroAddress) {
        setStatus(`❌ No owner found for domain <strong>${domain}</strong>.`);
      } else {
        setStatus(`✅ Domain owner for <strong>${domain}</strong> is: <span class="text-blue-600">${owner}</span>`);
      }
    } catch (err) {
      setStatus(`❌ Error fetching domain owner. ${extractEvmError(err)}`);
    }
  }

  const verifyOwnership = async () => {
    if (!domain || walletAddress === "") {
      setStatus("❌ Please enter a domain name and connect your wallet.");
      return;
    }
    setStatus("⏳ Verifying domain ownership...");
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      // Optionally sign a message
      const message = `Verifying ownership for ${domain}`;
      const signature = await signer.signMessage(message);
      setSignedMessage(signature);

      // For testing 
      // const tx = await contract.verifyDomain(domain);
      // await tx.wait();
      // await fetchVerifiedDomains();
      // setStatus("✅ Domain verified successfully on-chain.");
      // return;

      const verifySignature = await verifyFile();
      if (!verifySignature) {
        setStatus("⋙ Upload the wallet-proof.json file to your domain and try again.");
        return;
      }
      const recovered = ethers.verifyMessage(message, verifySignature);
      if (recovered.toLowerCase() === walletAddress.toLowerCase()) {
        const tx = await contract.verifyDomain(domain);
        await tx.wait();
        await fetchVerifiedDomains();
        setStatus("✅ Domain verified successfully on-chain.");
      } else {
        setStatus("⋙ Upload the wallet-proof.json file to your domain and try again.");
      }
    } catch (err) {
      const errorMessage = extractEvmError(err);
      setStatus(`❌ Error verifying domain. ${errorMessage}`);
    }
  };

  const verifyFile = async () => {
    const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(`https://${domain}/wallet-proof.json`)}`;
    const res = await fetch(proxyUrl);
    if (res.status !== 200) {
      return false;
    }
    const data = await res.json();
    const content = JSON.parse(data.contents);

    if (!content.signature) {
      return false;
    }
    return content.signature;
  }

  const fetchVerifiedDomains = async () => {    
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

      const [domains, timestamps] = await contract.getDomainsWithTimestamps(walletAddress);
      const data = domains.map((domain, index) => ({
        domain,
        timestamp: timestamps[index],
      }));
      setVerifiedDomains(data);
    } catch (err) {
      console.error("Failed to fetch verified domains:", err);
    }
  };

  const removeDomain = async (domain) => {
    if (!domain || walletAddress === "") {
      setStatus("❌ Please enter a domain name and connect your wallet.");
      return;
    }
    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);

      const tx = await contract.removeDomain(domain);
      await tx.wait();
      setStatus(`✅ Domain ${domain} removed successfully.`);
      fetchVerifiedDomains(); // Refresh the list after removal
    } catch (err) {
      console.error(err);
      const errorMessage = extractEvmError(err);
      setStatus(`❌ Error removing domain. ${errorMessage}`);
    }
  }

  const fetchNetwork = async () => {
    if (!window.ethereum) return setNetworkName("No wallet");

    const provider = new ethers.BrowserProvider(window.ethereum);
    const network = await provider.getNetwork();

    setNetworkName(network.name); // e.g., "sepolia", "homestead", "localhost"
  };

  useEffect(() => {
    connectWallet();
    fetchNetwork();
  }, []);

  useEffect(() => {
    if (walletAddress) {
      fetchVerifiedDomains();
    }
  }, [walletAddress]);

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800 font-sans">
      {/* Header */}
      <header className="bg-white shadow-md py-4 px-6">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold text-indigo-600">Web3 Site Verifier</h1>
            <div className="relative group inline-block">
              <button
                onClick={() => connectWallet(true)}
                className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition wallet cursor-pointer">
                {walletAddress
                  ? `Connected`
                  : "Connect Wallet"}
              </button>
              {walletAddress && (
                <div className={`absolute right-1 mt-2 w-max bg-gray-800 text-white text-sm rounded px-3 py-1 z-10 transition-opacity duration-200
                                ${showWalletTooltip ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} 
                                pointer-events-none`}>
                  {walletAddress}
                </div>
              )}
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-3xl mx-auto py-12 px-6 text-center">
        <h2 className="text-3xl font-bold mb-2">Verify Website Ownership</h2>
        {networkName && (
          <p className="text-gray-600 mb-6">
            Connected to {networkName}
          </p>
        )}
        <p className="text-gray-600 mb-6">
          Prove that you own a domain by signing a message and uploading a
          verification file to your website.
        </p>

        <div className="mb-4">
          <input
            type="text"
            placeholder="yourdomain.com"
            className="w-full border border-gray-300 p-3 rounded-md shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
          />
        </div>

        <div className="flex justify-center flex-wrap gap-2">
          <button onClick={verifyOwnership} className="bg-green-600 text-white px-6 py-2 rounded-md hover:bg-green-700 transition cursor-pointer">
            Verify Ownership
          </button>
          <button onClick={() => getDomainOwner(domain)} className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition cursor-pointer">
            Check Domain Owner
          </button>
        </div>

        {status && <p className="mt-4 text-sm font-medium" dangerouslySetInnerHTML={{ __html: status }}></p>}

        {verifiedDomains.length > 0 && (
          <div className="mt-6">
            <h2 className="text-lg font-semibold">Your Verified Domains:</h2>
            <ul className="list-disc list-inside text-left">
              {verifiedDomains
                .map((d, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-gray-200 shadow-sm p-5 mt-4">
                    <li className="list-none">{d.domain} | <span className="text-gray-500 text-sm">{new Date(Number(d.timestamp) * 1000).toLocaleString()}</span></li>
                    <button className="text-red-500 text-[14px] rounded hover:text-red-700 transition cursor-pointer" onClick={() => removeDomain(d.domain)}><i className="fas fa-trash"></i></button>
                  </div>
              ))}
            </ul>
          </div>
        )}
        {signedMessage && (
          <div className="mt-8 text-left bg-gray-100 p-4 rounded-md shadow">
            <div className="flex flex-row justify-between mb-4">
              <p className="mb-2 font-semibold">📄 Add this file to your website:</p>
              <a
                href={`data:text/plain;charset=utf-8,${encodeURIComponent(
                  JSON.stringify({ signature: signedMessage }, null, 2)
                )}`}
                download="wallet-proof.json"
                className="text-blue-600 hover:underline"
              >
                💾 wallet-proof.json
              </a>
            </div>
            <p className="text-xs mb-1 text-gray-700">
              <code>https://{domain || "yourdomain.com"}/wallet-proof.json</code>
            </p>
            <pre className="bg-white p-2 rounded text-left text-xs overflow-x-auto">
{`{
  "signature": "${signedMessage}"
}`}
            </pre>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="text-center text-sm text-gray-500 py-6">
        © {new Date().getFullYear()} Web3 Site Verifier · Built by <a className="text-blue-500 hover:underline" href="https://www.kadekdodik.my.id" target="_blank" rel="noopener noreferrer">Kadek Dodik</a>
      </footer>
    </div>
  );
}
