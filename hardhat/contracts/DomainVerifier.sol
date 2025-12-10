// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;
import "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";

contract DomainVerifier is Initializable {
    mapping(address => string[]) public domains;

    // Must be called during proxy deployment
    function initialize() public initializer {
        // Optional: Any setup logic here
    }
    
    function verifyDomain(string calldata domain) external {
        require(bytes(domain).length > 0, "Domain cannot be empty");
        // check existing domain 
        for (uint i = 0; i < domains[msg.sender].length; i++) {
            require(keccak256(bytes(domains[msg.sender][i])) != keccak256(bytes(domain)), "Domain already exists");
        }
        domains[msg.sender].push(domain);
    }

    function getDomains(address owner) external view returns (string[] memory) {
        return domains[owner];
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

        // Move the last element into the place to delete
        list[indexToRemove] = list[list.length - 1];
        list.pop();
    }
}
