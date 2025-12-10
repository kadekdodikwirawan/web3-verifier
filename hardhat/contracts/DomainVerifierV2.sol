// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract DomainVerifierV2 is Initializable {
    // Store domains per user
    mapping(address => string[]) public domains;

    // Map domain => timestamp of verification
    mapping(string => uint256) public domainTimestamps;

    // Map domain => who verified it
    mapping(string => address) public domainOwners;

    // Must be called during proxy deployment
    function initialize() public initializer {
        // Optional: initialize state if needed
    }

    /// @notice Add domain if not already verified by anyone
    function verifyDomain(string calldata domain) external returns (address) {
        require(bytes(domain).length > 0, "Domain cannot be empty");

        address existingOwner = domainOwners[domain];
        require(existingOwner == address(0), "Domain already verified by another user");

        domains[msg.sender].push(domain);
        domainTimestamps[domain] = block.timestamp;
        domainOwners[domain] = msg.sender;

        return msg.sender;
    }

    function getDomains(address owner) external view returns (string[] memory) {
        return domains[owner];
    }

    function getDomainsWithTimestamps(address owner) external view returns (string[] memory, uint256[] memory) {
        string[] storage userDomains = domains[owner];
        uint256[] memory timestamps = new uint256[](userDomains.length);

        for (uint i = 0; i < userDomains.length; i++) {
            timestamps[i] = domainTimestamps[userDomains[i]];
        }

        return (userDomains, timestamps);
    }

    function removeDomain(string calldata domain) external {
        string[] storage list = domains[msg.sender];
        uint indexToRemove = list.length;

        for (uint i = 0; i < list.length; i++) {
            if (keccak256(bytes(list[i])) == keccak256(bytes(domain))) {
                indexToRemove = i;
                break;
            }
        }

        require(indexToRemove < list.length, "Domain not found");

        list[indexToRemove] = list[list.length - 1];
        list.pop();

        // Clear associated metadata
        delete domainTimestamps[domain];
        delete domainOwners[domain];
    }

    function getDomainTimestamp(string calldata domain) external view returns (uint256) {
        return domainTimestamps[domain];
    }

    function getDomainOwner(string calldata domain) external view returns (address) {
        return domainOwners[domain];
    }
}
