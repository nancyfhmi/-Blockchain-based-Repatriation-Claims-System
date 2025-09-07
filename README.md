# 🏛️ Blockchain-based Repatriation Claims System

Welcome to a revolutionary platform for handling repatriation claims of cultural artifacts! This Web3 project uses the Stacks blockchain and Clarity smart contracts to create an immutable, transparent system for verifying historical ownership chains. It addresses the real-world problem of disputed cultural heritage items—often looted or illegally exported during colonial eras—by enabling countries, indigenous groups, or rightful heirs to submit claims, provide evidence, and resolve disputes through a decentralized verification process. Museums and collectors can register artifacts with provenance histories, reducing fraud and facilitating ethical returns.

## ✨ Features

🔍 Register artifacts with detailed provenance histories  
📜 Submit repatriation claims linked to verifiable evidence hashes  
⛓️ Track immutable ownership chains from origin to current holder  
🗳️ Multi-party verification by experts, historians, or stakeholders  
⚖️ Dispute resolution with voting or arbitration mechanisms  
📂 Store and query evidence documents (via IPFS hashes)  
✅ Automatic status updates for claims (e.g., pending, verified, resolved)  
🚫 Prevent fraudulent claims through uniqueness checks and timestamps  
🔒 Role-based access for claimants, owners, verifiers, and arbitrators  
🌍 Global accessibility for international repatriation efforts  

## 🛠 How It Works

This system involves 8 interconnected Clarity smart contracts, designed for modularity and security on the Stacks blockchain. Artifacts are represented as unique NFTs for easy transfer and tracking. The process ensures transparency while protecting sensitive historical data.

**For Artifact Owners (e.g., Museums or Collectors)**  
- Register an artifact in the ArtifactRegistry contract with its ID, description, origin details, and initial ownership chain (as a list of historical transfers).  
- Upload evidence hashes (e.g., photos, documents) to the EvidenceStorage contract.  
- If transferring ownership, use the OwnershipTransfer contract to record the change immutably.  

**For Claimants (e.g., Countries or Indigenous Groups)**  
- Submit a claim via the ClaimSubmission contract, referencing the artifact ID and providing evidence hashes.  
- The system automatically checks for existing claims using the UniquenessChecker contract to avoid duplicates.  

**For Verifiers and Arbitrators**  
- Experts register roles in the UserRoles contract.  
- Review claims in the VerificationProcess contract, voting on validity based on the ownership chain from the HistoryTracker contract.  
- If disputed, escalate to the DisputeResolution contract for final arbitration (e.g., multi-sig voting).  

**Overall Flow**  
1. Artifact registration creates an NFT and initializes its history.  
2. Claims trigger a verification period where stakeholders review evidence.  
3. Successful claims can lead to ownership transfer or escrow for physical repatriation.  
4. All actions are timestamped and queryable for public transparency.  

Boom! Disputed artifacts now have a fair, blockchain-backed path to justice.

## 📂 Smart Contracts Overview

This project uses 8 Clarity smart contracts for a robust, scalable system:

1. **ArtifactRegistry.clar**: Handles artifact registration, NFT minting, and basic metadata storage (e.g., name, origin country, description).  
2. **OwnershipTransfer.clar**: Manages secure transfers of artifact ownership, updating the chain of custody.  
3. **HistoryTracker.clar**: Maintains an immutable log of all ownership changes and historical events for each artifact.  
4. **ClaimSubmission.clar**: Allows users to submit repatriation claims with linked evidence and justifications.  
5. **EvidenceStorage.clar**: Stores hashes of supporting documents (e.g., IPFS CIDs for photos, legal papers) and verifies their integrity.  
6. **VerificationProcess.clar**: Coordinates verifier reviews, voting on claim validity, and status updates.  
7. **DisputeResolution.clar**: Resolves conflicts through arbitration, including multi-party consensus mechanisms.  
8. **UserRoles.clar**: Defines and assigns roles (e.g., owner, claimant, verifier) with permission checks across contracts.  

These contracts interact via public functions and read-only queries, ensuring data consistency. For example, ClaimSubmission calls HistoryTracker to validate chains before proceeding.

## 🚀 Getting Started

- Install the Clarinet SDK for Clarity development.  
- Deploy contracts on the Stacks testnet.  
- Integrate with a frontend (e.g., React + Hiro Wallet) for user interactions.  
- Test with sample artifacts like "Elgin Marbles" to simulate real claims.  

This project promotes ethical cultural preservation while leveraging blockchain's strengths in transparency and immutability. Let's repatriate history!