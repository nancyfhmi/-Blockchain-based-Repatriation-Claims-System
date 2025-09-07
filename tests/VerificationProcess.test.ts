import { describe, it, expect, beforeEach } from "vitest";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_CLAIM_ID = 101;
const ERR_INVALID_VERIFIER = 102;
const ERR_INVALID_VOTE = 103;
const ERR_VERIFICATION_NOT_FOUND = 104;
const ERR_VERIFICATION_ALREADY_EXISTS = 105;
const ERR_VERIFICATION_NOT_STARTED = 106;
const ERR_VERIFICATION_ALREADY_FINALIZED = 107;
const ERR_INSUFFICIENT_VOTES = 108;
const ERR_INVALID_STATUS = 109;
const ERR_INVALID_TIMESTAMP = 110;
const ERR_VERIFIER_ALREADY_VOTED = 111;
const ERR_INVALID_EVIDENCE_HASH = 112;
const ERR_INVALID_OWNERSHIP_CHAIN = 113;
const ERR_INVALID_ARBITRATION = 114;
const ERR_MAX_VERIFICATIONS_EXCEEDED = 115;
const ERR_INVALID_VERIFIER_ROLE = 116;
const ERR_INVALID_CLAIMANT = 117;
const ERR_INVALID_OWNER = 118;
const ERR_INVALID_HISTORY = 119;
const ERR_INVALID_RESOLUTION = 120;
const ERR_VERIFICATION_EXPIRED = 121;
const ERR_INVALID_VOTE_WEIGHT = 122;
const ERR_INVALID_THRESHOLD = 123;
const ERR_ARBITRATOR_NOT_ALLOWED = 124;
const ERR_INVALID_DISPUTE_REASON = 125;
const ERR_INVALID_APPEAL = 126;
const ERR_APPEAL_ALREADY_SUBMITTED = 127;
const ERR_INVALID_APPEAL_TIMESTAMP = 128;
const ERR_INVALID_FINAL_DECISION = 129;
const ERR_INSUFFICIENT_EVIDENCE = 130;

interface Geolocation {
  lat: number;
  lon: number;
}

interface Verification {
  claimId: number;
  artifactId: number;
  status: string;
  startTimestamp: number;
  endTimestamp: number | null;
  voteCountYes: number;
  voteCountNo: number;
  totalVotes: number;
  claimant: string;
  currentOwner: string;
  evidenceHash: string;
  ownershipChainValid: boolean;
  resolution: string | null;
  arbitrated: boolean;
  appealSubmitted: boolean;
  appealTimestamp: number | null;
  finalDecision: string | null;
}

interface Vote {
  vote: boolean;
  weight: number;
  timestamp: number;
  reason: string;
}

interface Verifier {
  role: string;
  verified: boolean;
  voteWeight: number;
  registrationTimestamp: number;
}

interface Appeal {
  appellant: string;
  reason: string;
  additionalEvidenceHash: string | null;
  timestamp: number;
}

class VerificationProcessMock {
  state!: {
    nextVerificationId: number;
    maxVerifications: number;
    minVotesRequired: number;
    voteThreshold: number;
    verificationTimeout: number;
    adminPrincipal: string;
    verifications: Map<number, Verification>;
    votes: Map<string, Vote>;
    verifiers: Map<string, Verifier>;
    appeals: Map<number, Appeal>;
  };
  blockHeight = 0;
  caller = "ST1TEST";

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextVerificationId: 0,
      maxVerifications: 5000,
      minVotesRequired: 3,
      voteThreshold: 66,
      verificationTimeout: 1440,
      adminPrincipal: this.caller,
      verifications: new Map(),
      votes: new Map(),
      verifiers: new Map(),
      appeals: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
  }

  private getVoteKey(verificationId: number, verifier: string): string {
    return `${verificationId}-${verifier}`;
  }

  registerVerifier(role: string, weight: number) {
    if (weight < 1 || weight > 10) return { ok: false, value: ERR_INVALID_VOTE_WEIGHT };
    if (this.state.verifiers.has(this.caller)) return { ok: false, value: ERR_INVALID_VERIFIER };
    this.state.verifiers.set(this.caller, {
      role,
      verified: false,
      voteWeight: weight,
      registrationTimestamp: this.blockHeight,
    });
    return { ok: true, value: true };
  }

  verifyVerifier(verifier: string) {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const v = this.state.verifiers.get(verifier);
    if (!v) return { ok: false, value: ERR_INVALID_VERIFIER };
    this.state.verifiers.set(verifier, { ...v, verified: true });
    return { ok: true, value: true };
  }

  startVerification(claimId: number, artifactId: number, evidenceHash: string, claimant: string, owner: string) {
    const nextId = this.state.nextVerificationId;
    if (nextId >= this.state.maxVerifications) return { ok: false, value: ERR_MAX_VERIFICATIONS_EXCEEDED };
    if (evidenceHash.length !== 64 || !/^[0-9a-fA-F]+$/.test(evidenceHash)) return { ok: false, value: ERR_INVALID_EVIDENCE_HASH };
    this.state.verifications.set(nextId, {
      claimId,
      artifactId,
      status: "pending",
      startTimestamp: this.blockHeight,
      endTimestamp: null,
      voteCountYes: 0,
      voteCountNo: 0,
      totalVotes: 0,
      claimant,
      currentOwner: owner,
      evidenceHash,
      ownershipChainValid: true,
      resolution: null,
      arbitrated: false,
      appealSubmitted: false,
      appealTimestamp: null,
      finalDecision: null,
    });
    this.state.nextVerificationId++;
    return { ok: true, value: nextId };
  }

  submitVote(verificationId: number, vote: boolean, reason: string) {
    const verification = this.state.verifications.get(verificationId);
    if (!verification) return { ok: false, value: ERR_VERIFICATION_NOT_FOUND };
    const verifierInfo = this.state.verifiers.get(this.caller);
    if (!verifierInfo || !verifierInfo.verified) return { ok: false, value: ERR_INVALID_VERIFIER_ROLE };
    if (verification.status !== "in-progress") return { ok: false, value: ERR_VERIFICATION_NOT_STARTED };
    const voteKey = this.getVoteKey(verificationId, this.caller);
    if (this.state.votes.has(voteKey)) return { ok: false, value: ERR_VERIFIER_ALREADY_VOTED };
    if (this.blockHeight >= verification.startTimestamp + this.state.verificationTimeout) return { ok: false, value: ERR_VERIFICATION_EXPIRED };
    this.state.votes.set(voteKey, {
      vote,
      weight: verifierInfo.voteWeight,
      timestamp: this.blockHeight,
      reason,
    });
    const updatedVerification: Verification = {
      ...verification,
      voteCountYes: vote ? verification.voteCountYes + verifierInfo.voteWeight : verification.voteCountYes,
      voteCountNo: !vote ? verification.voteCountNo + verifierInfo.voteWeight : verification.voteCountNo,
      totalVotes: verification.totalVotes + 1,
    };
    this.state.verifications.set(verificationId, updatedVerification);
    return { ok: true, value: true };
  }

  finalizeVerification(verificationId: number) {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const verification = this.state.verifications.get(verificationId);
    if (!verification) return { ok: false, value: ERR_VERIFICATION_NOT_FOUND };
    if (verification.status !== "in-progress") return { ok: false, value: ERR_VERIFICATION_NOT_STARTED };
    if (verification.totalVotes < this.state.minVotesRequired) return { ok: false, value: ERR_INSUFFICIENT_VOTES };
    if (this.blockHeight < verification.startTimestamp + this.state.verificationTimeout) return { ok: false, value: ERR_VERIFICATION_EXPIRED };
    const yesPercent = Math.floor((verification.voteCountYes * 100) / (verification.voteCountYes + verification.voteCountNo));
    const newStatus = yesPercent >= this.state.voteThreshold ? "resolved" : "disputed";
    const newResolution = yesPercent >= this.state.voteThreshold ? "Claim approved" : "Claim rejected";
    const newDecision = yesPercent >= this.state.voteThreshold ? "approved" : "rejected";
    const updated: Verification = {
      ...verification,
      status: newStatus,
      endTimestamp: this.blockHeight,
      resolution: newResolution,
      finalDecision: newDecision,
    };
    this.state.verifications.set(verificationId, updated);
    return { ok: true, value: newStatus };
  }

  submitAppeal(verificationId: number, reason: string, additionalEvidenceHash: string | null) {
    const verification = this.state.verifications.get(verificationId);
    if (!verification) return { ok: false, value: ERR_VERIFICATION_NOT_FOUND };
    if (this.caller !== verification.claimant && this.caller !== verification.currentOwner) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (verification.status !== "disputed") return { ok: false, value: ERR_INVALID_STATUS };
    if (verification.appealSubmitted) return { ok: false, value: ERR_APPEAL_ALREADY_SUBMITTED };
    if (reason.length === 0) return { ok: false, value: ERR_INVALID_DISPUTE_REASON };
    if (additionalEvidenceHash && (additionalEvidenceHash.length !== 64 || !/^[0-9a-fA-F]+$/.test(additionalEvidenceHash))) {
      return { ok: false, value: ERR_INVALID_EVIDENCE_HASH };
    }
    if (this.blockHeight > verification.startTimestamp + 720) return { ok: false, value: ERR_INVALID_APPEAL_TIMESTAMP };
    this.state.appeals.set(verificationId, {
      appellant: this.caller,
      reason,
      additionalEvidenceHash,
      timestamp: this.blockHeight,
    });
    const updated: Verification = {
      ...verification,
      appealSubmitted: true,
      appealTimestamp: this.blockHeight,
      status: "under-appeal",
    };
    this.state.verifications.set(verificationId, updated);
    return { ok: true, value: true };
  }

  arbitrateVerification(verificationId: number, decision: string, reason: string) {
    if (this.caller !== this.state.adminPrincipal) return { ok: false, value: ERR_NOT_AUTHORIZED };
    const verification = this.state.verifications.get(verificationId);
    if (!verification) return { ok: false, value: ERR_VERIFICATION_NOT_FOUND };
    if (verification.status !== "disputed" && verification.status !== "under-appeal") return { ok: false, value: ERR_INVALID_STATUS };
    if (!["approved", "rejected", "escalated"].includes(decision)) return { ok: false, value: ERR_INVALID_FINAL_DECISION };
    if (reason.length === 0) return { ok: false, value: ERR_INVALID_DISPUTE_REASON };
    const updated: Verification = {
      ...verification,
      status: "finalized",
      endTimestamp: this.blockHeight,
      resolution: reason,
      arbitrated: true,
      finalDecision: decision,
    };
    this.state.verifications.set(verificationId, updated);
    return { ok: true, value: true };
  }

  getVerification(id: number) {
    const v = this.state.verifications.get(id);
    return v ? { ok: true, value: v } : { ok: false, value: null };
  }
}

describe("VerificationProcess", () => {
  let contract: VerificationProcessMock;

  beforeEach(() => {
    contract = new VerificationProcessMock();
  });

  it("registers a verifier successfully", () => {
    const result = contract.registerVerifier("historian", 5);
    expect(result.ok).toBe(true);
  });

  it("rejects invalid vote weight for verifier", () => {
    const result = contract.registerVerifier("historian", 0);
    expect(result).toEqual({ ok: false, value: ERR_INVALID_VOTE_WEIGHT });
  });

  it("verifies a verifier as admin", () => {
    contract.registerVerifier("historian", 5);
    const result = contract.verifyVerifier("ST1TEST");
    expect(result.ok).toBe(true);
  });

  it("rejects verify verifier if not admin", () => {
    contract.caller = "ST2OTHER";
    contract.registerVerifier("historian", 5);
    const result = contract.verifyVerifier("ST2OTHER");
    expect(result).toEqual({ ok: false, value: ERR_NOT_AUTHORIZED });
  });

  it("starts a verification successfully", () => {
    const result = contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    expect(result.ok).toBe(true);
    expect(contract.getVerification(0).value?.status).toBe("pending");
  });

  it("rejects start verification with invalid evidence hash", () => {
    const result = contract.startVerification(1, 100, "invalid", "STCLAIMANT", "STOWNER");
    expect(result).toEqual({ ok: false, value: ERR_INVALID_EVIDENCE_HASH });
  });

  it("submits a vote successfully", () => {
    contract.registerVerifier("historian", 5);
    contract.verifyVerifier("ST1TEST");
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress" });
    const result = contract.submitVote(0, true, "Valid claim");
    expect(result.ok).toBe(true);
    expect(contract.getVerification(0).value?.voteCountYes).toBe(5);
  });

  it("rejects vote if not verified verifier", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress" });
    const result = contract.submitVote(0, true, "Valid");
    expect(result).toEqual({ ok: false, value: ERR_INVALID_VERIFIER_ROLE });
  });

  it("rejects vote if already voted", () => {
    contract.registerVerifier("historian", 5);
    contract.verifyVerifier("ST1TEST");
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress" });
    contract.submitVote(0, true, "Valid");
    const result = contract.submitVote(0, false, "Invalid");
    expect(result).toEqual({ ok: false, value: ERR_VERIFIER_ALREADY_VOTED });
  });

  it("rejects vote if verification expired", () => {
    contract.registerVerifier("historian", 5);
    contract.verifyVerifier("ST1TEST");
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress" });
    contract.blockHeight += 1441;
    const result = contract.submitVote(0, true, "Valid");
    expect(result).toEqual({ ok: false, value: ERR_VERIFICATION_EXPIRED });
  });

  it("finalizes verification successfully", () => {
    contract.registerVerifier("historian", 5);
    contract.verifyVerifier("ST1TEST");
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress", totalVotes: 3, voteCountYes: 10, voteCountNo: 5 });
    contract.blockHeight += 1441;
    const result = contract.finalizeVerification(0);
    expect(result.ok).toBe(true);
    expect(result.value).toBe("resolved");
  });

  it("rejects finalize if insufficient votes", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress", totalVotes: 2 });
    contract.blockHeight += 1441;
    const result = contract.finalizeVerification(0);
    expect(result).toEqual({ ok: false, value: ERR_INSUFFICIENT_VOTES });
  });

  it("rejects finalize if not expired", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "in-progress", totalVotes: 3 });
    const result = contract.finalizeVerification(0);
    expect(result).toEqual({ ok: false, value: ERR_VERIFICATION_EXPIRED });
  });

  it("submits appeal successfully", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "disputed" });
    contract.caller = "STCLAIMANT";
    const result = contract.submitAppeal(0, "New evidence", "b".repeat(64));
    expect(result.ok).toBe(true);
    expect(contract.getVerification(0).value?.status).toBe("under-appeal");
  });

  it("rejects appeal if already submitted", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "disputed", appealSubmitted: true });
    contract.caller = "STCLAIMANT";
    const result = contract.submitAppeal(0, "New evidence", null);
    expect(result).toEqual({ ok: false, value: ERR_APPEAL_ALREADY_SUBMITTED });
  });

  it("rejects appeal if invalid status", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "pending" });
    contract.caller = "STCLAIMANT";
    const result = contract.submitAppeal(0, "New evidence", null);
    expect(result).toEqual({ ok: false, value: ERR_INVALID_STATUS });
  });

  it("arbitrates verification successfully", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "disputed" });
    contract.caller = "ST1TEST";
    const result = contract.arbitrateVerification(0, "approved", "Valid reason");
    expect(result.ok).toBe(true);
    expect(contract.getVerification(0).value?.status).toBe("finalized");
  });

  it("rejects arbitration if not admin", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "disputed" });
    contract.caller = "STOTHER";
    const result = contract.arbitrateVerification(0, "approved", "Valid");
    expect(result).toEqual({ ok: false, value: ERR_NOT_AUTHORIZED });
  });

  it("rejects arbitration with invalid decision", () => {
    contract.startVerification(1, 100, "a".repeat(64), "STCLAIMANT", "STOWNER");
    const v = contract.state.verifications.get(0)!;
    contract.state.verifications.set(0, { ...v, status: "disputed" });
    const result = contract.arbitrateVerification(0, "invalid", "Valid");
    expect(result).toEqual({ ok: false, value: ERR_INVALID_FINAL_DECISION });
  });
});