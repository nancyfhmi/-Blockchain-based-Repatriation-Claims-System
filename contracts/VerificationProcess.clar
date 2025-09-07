(define-constant ERR-NOT-AUTHORIZED (err u100))
(define-constant ERR-INVALID-CLAIM-ID (err u101))
(define-constant ERR-INVALID-VERIFIER (err u102))
(define-constant ERR-INVALID-VOTE (err u103))
(define-constant ERR-VERIFICATION-NOT-FOUND (err u104))
(define-constant ERR-VERIFICATION-ALREADY-EXISTS (err u105))
(define-constant ERR-VERIFICATION-NOT-STARTED (err u106))
(define-constant ERR-VERIFICATION-ALREADY-FINALIZED (err u107))
(define-constant ERR-INSUFFICIENT-VOTES (err u108))
(define-constant ERR-INVALID-STATUS (err u109))
(define-constant ERR-INVALID-TIMESTAMP (err u110))
(define-constant ERR-VERIFIER-ALREADY-VOTED (err u111))
(define-constant ERR-INVALID-EVIDENCE-HASH (err u112))
(define-constant ERR-INVALID-OWNERSHIP-CHAIN (err u113))
(define-constant ERR-INVALID-ARBITRATION (err u114))
(define-constant ERR-MAX-VERIFICATIONS-EXCEEDED (err u115))
(define-constant ERR-INVALID-VERIFIER-ROLE (err u116))
(define-constant ERR-INVALID-CLAIMANT (err u117))
(define-constant ERR-INVALID-OWNER (err u118))
(define-constant ERR-INVALID-HISTORY (err u119))
(define-constant ERR-INVALID-RESOLUTION (err u120))
(define-constant ERR-VERIFICATION-EXPIRED (err u121))
(define-constant ERR-INVALID-VOTE_WEIGHT (err u122))
(define-constant ERR-INVALID-THRESHOLD (err u123))
(define-constant ERR-ARBITRATOR-NOT-ALLOWED (err u124))
(define-constant ERR-INVALID-DISPUTE_REASON (err u125))
(define-constant ERR-INVALID-APPEAL (err u126))
(define-constant ERR-APPEAL_ALREADY_SUBMITTED (err u127))
(define-constant ERR-INVALID-APPEAL_TIMESTAMP (err u128))
(define-constant ERR-INVALID_FINAL_DECISION (err u129))
(define-constant ERR-INSUFFICIENT_EVIDENCE (err u130))

(define-data-var next-verification-id uint u0)
(define-data-var max-verifications uint u5000)
(define-data-var verification-fee uint u500)
(define-data-var min-votes-required uint u3)
(define-data-var vote-threshold uint u66)
(define-data-var verification-timeout uint u1440)
(define-data-var admin-principal principal tx-sender)

(define-map verifications
  uint
  {
    claim-id: uint,
    artifact-id: uint,
    status: (string-ascii 20),
    start-timestamp: uint,
    end-timestamp: (optional uint),
    vote-count-yes: uint,
    vote-count-no: uint,
    total-votes: uint,
    claimant: principal,
    current-owner: principal,
    evidence-hash: (buff 32),
    ownership-chain-valid: bool,
    resolution: (optional (string-ascii 100)),
    arbitrated: bool,
    appeal-submitted: bool,
    appeal-timestamp: (optional uint),
    final-decision: (optional (string-ascii 50))
  }
)

(define-map votes
  { verification-id: uint, verifier: principal }
  {
    vote: bool,
    weight: uint,
    timestamp: uint,
    reason: (string-utf8 200)
  }
)

(define-map verifiers
  principal
  {
    role: (string-ascii 20),
    verified: bool,
    vote-weight: uint,
    registration-timestamp: uint
  }
)

(define-map appeals
  uint
  {
    appellant: principal,
    reason: (string-utf8 500),
    additional-evidence-hash: (optional (buff 32)),
    timestamp: uint
  }
)

(define-read-only (get-verification (id uint))
  (map-get? verifications id)
)

(define-read-only (get-vote (verification-id uint) (verifier principal))
  (map-get? votes { verification-id: verification-id, verifier: verifier })
)

(define-read-only (get-verifier (p principal))
  (map-get? verifiers p)
)

(define-read-only (get-appeal (id uint))
  (map-get? appeals id)
)

(define-read-only (get-verification-count)
  (ok (var-get next-verification-id))
)

(define-private (validate-claim-id (claim-id uint))
  (ok true)
)

(define-private (validate-artifact-id (artifact-id uint))
  (ok true)
)

(define-private (validate-verifier (verifier principal))
  (let ((v (map-get? verifiers verifier)))
    (match v info
      (if (get verified info)
        (ok true)
        ERR-INVALID-VERIFIER-ROLE)
      ERR-INVALID-VERIFIER))
)

(define-private (validate-vote (vote bool))
  (ok true)
)

(define-private (validate-status (status (string-ascii 20)))
  (if (or (is-eq status "pending") (is-eq status "in-progress") (is-eq status "finalized") (is-eq status "disputed") (is-eq status "resolved"))
    (ok true)
    ERR-INVALID-STATUS)
)

(define-private (validate-timestamp (ts uint))
  (if (>= ts block-height)
    (ok true)
    ERR-INVALID-TIMESTAMP)
)

(define-private (validate-evidence-hash (h (buff 32)))
  (if (is-eq (len h) u32)
    (ok true)
    ERR-INVALID-EVIDENCE-HASH)
)

(define-private (validate-ownership-chain (artifact-id uint))
  (let ((chain (contract-call? .history-tracker get-ownership-chain artifact-id)))
    (if (is-ok chain)
      (ok true)
      ERR-INVALID-OWNERSHIP-CHAIN))
)

(define-private (validate-vote-weight (w uint))
  (if (and (>= w u1) (<= w u10))
    (ok true)
    ERR-INVALID-VOTE_WEIGHT)
)

(define-private (validate-threshold (t uint))
  (if (and (>= t u50) (<= t u100))
    (ok true)
    ERR-INVALID-THRESHOLD)
)

(define-private (validate-dispute-reason (reason (string-utf8 500)))
  (if (> (len reason) u0)
    (ok true)
    ERR-INVALID-DISPUTE_REASON)
)

(define-private (validate-appeal-timestamp (ts uint))
  (if (<= ts (+ block-height u720))
    (ok true)
    ERR-INVALID-APPEAL_TIMESTAMP)
)

(define-private (validate-final-decision (decision (string-ascii 50)))
  (if (or (is-eq decision "approved") (is-eq decision "rejected") (is-eq decision "escalated"))
    (ok true)
    ERR-INVALID_FINAL_DECISION)
)

(define-public (set-admin (new-admin principal))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (var-set admin-principal new-admin)
    (ok true))
)

(define-public (set-max-verifications (new-max uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (var-set max-verifications new-max)
    (ok true))
)

(define-public (set-min-votes-required (new-min uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (var-set min-votes-required new-min)
    (ok true))
)

(define-public (set-vote-threshold (new-threshold uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (try! (validate-threshold new-threshold))
    (var-set vote-threshold new-threshold)
    (ok true))
)

(define-public (set-verification-timeout (new-timeout uint))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (var-set verification-timeout new-timeout)
    (ok true))
)

(define-public (register-verifier (role (string-ascii 20)) (weight uint))
  (begin
    (try! (validate-vote-weight weight))
    (asserts! (is-none (map-get? verifiers tx-sender)) ERR-INVALID-VERIFIER)
    (map-set verifiers tx-sender
      {
        role: role,
        verified: false,
        vote-weight: weight,
        registration-timestamp: block-height
      })
    (ok true))
)

(define-public (verify-verifier (verifier principal))
  (begin
    (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
    (let ((v (map-get? verifiers verifier)))
      (match v info
        (begin
          (map-set verifiers verifier (merge info { verified: true }))
          (ok true))
        ERR-INVALID-VERIFIER)))
)

(define-public (start-verification (claim-id uint) (artifact-id uint) (evidence-hash (buff 32)) (claimant principal) (owner principal))
  (let ((next-id (var-get next-verification-id))
        (current-max (var-get max-verifications)))
    (asserts! (< next-id current-max) ERR-MAX-VERIFICATIONS-EXCEEDED)
    (try! (validate-claim-id claim-id))
    (try! (validate-artifact-id artifact-id))
    (try! (validate-evidence-hash evidence-hash))
    (try! (validate-ownership-chain artifact-id))
    (asserts! (is-eq (unwrap-panic (contract-call? .claim-submission get-claimant claim-id)) claimant) ERR-INVALID-CLAIMANT)
    (asserts! (is-eq (unwrap-panic (contract-call? .artifact-registry get-owner artifact-id)) owner) ERR-INVALID-OWNER)
    (map-set verifications next-id
      {
        claim-id: claim-id,
        artifact-id: artifact-id,
        status: "pending",
        start-timestamp: block-height,
        end-timestamp: none,
        vote-count-yes: u0,
        vote-count-no: u0,
        total-votes: u0,
        claimant: claimant,
        current-owner: owner,
        evidence-hash: evidence-hash,
        ownership-chain-valid: true,
        resolution: none,
        arbitrated: false,
        appeal-submitted: false,
        appeal-timestamp: none,
        final-decision: none
      })
    (var-set next-verification-id (+ next-id u1))
    (print { event: "verification-started", id: next-id })
    (ok next-id))
)

(define-public (submit-vote (verification-id uint) (vote bool) (reason (string-utf8 200)))
  (let ((verification (map-get? verifications verification-id)))
    (match verification v
      (let ((verifier-info (unwrap-panic (map-get? verifiers tx-sender)))
            (weight (get vote-weight verifier-info)))
        (try! (validate-verifier tx-sender))
        (try! (validate-vote vote))
        (asserts! (is-eq (get status v) "in-progress") ERR-VERIFICATION-NOT-STARTED)
        (asserts! (is-none (map-get? votes { verification-id: verification-id, verifier: tx-sender })) ERR-VERIFIER-ALREADY-VOTED)
        (asserts! (< block-height (+ (get start-timestamp v) (var-get verification-timeout))) ERR-VERIFICATION-EXPIRED)
        (map-set votes { verification-id: verification-id, verifier: tx-sender }
          {
            vote: vote,
            weight: weight,
            timestamp: block-height,
            reason: reason
          })
        (map-set verifications verification-id
          (merge v {
            vote-count-yes: (if vote (+ (get vote-count-yes v) weight) (get vote-count-yes v)),
            vote-count-no: (if vote (get vote-count-no v) (+ (get vote-count-no v) weight)),
            total-votes: (+ (get total-votes v) u1)
          }))
        (print { event: "vote-submitted", verification-id: verification-id, verifier: tx-sender, vote: vote })
        (ok true))
      ERR-VERIFICATION-NOT-FOUND))
)

(define-public (finalize-verification (verification-id uint))
  (let ((verification (map-get? verifications verification-id)))
    (match verification v
      (begin
        (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
        (asserts! (is-eq (get status v) "in-progress") ERR-VERIFICATION-NOT-STARTED)
        (asserts! (>= (get total-votes v) (var-get min-votes-required)) ERR-INSUFFICIENT-VOTES)
        (asserts! (>= block-height (+ (get start-timestamp v) (var-get verification-timeout))) ERR-VERIFICATION-EXPIRED)
        (let ((yes-percent (/ (* (get vote-count-yes v) u100) (+ (get vote-count-yes v) (get vote-count-no v)))))
          (let ((new-status (if (>= yes-percent (var-get vote-threshold)) "resolved" "disputed"))
                (new-resolution (if (>= yes-percent (var-get vote-threshold)) (some "Claim approved") (some "Claim rejected")))
                (new-decision (if (>= yes-percent (var-get vote-threshold)) (some "approved") (some "rejected"))))
            (map-set verifications verification-id
              (merge v {
                status: new-status,
                end-timestamp: (some block-height),
                resolution: new-resolution,
                final-decision: new-decision
              }))
            (if (is-eq new-status "resolved")
              (try! (contract-call? .ownership-transfer initiate-transfer (get artifact-id v) (get claimant v)))
              (ok true))
            (print { event: "verification-finalized", id: verification-id, status: new-status })
            (ok new-status))))
      ERR-VERIFICATION-NOT-FOUND))
)

(define-public (submit-appeal (verification-id uint) (reason (string-utf8 500)) (additional-evidence-hash (optional (buff 32))))
  (let ((verification (map-get? verifications verification-id)))
    (match verification v
      (begin
        (asserts! (or (is-eq tx-sender (get claimant v)) (is-eq tx-sender (get current-owner v))) ERR-NOT-AUTHORIZED)
        (asserts! (is-eq (get status v) "disputed") ERR-INVALID_STATUS)
        (asserts! (not (get appeal-submitted v)) ERR-APPEAL_ALREADY_SUBMITTED)
        (try! (validate-dispute-reason reason))
        (match additional-evidence-hash h (try! (validate-evidence-hash h)) true)
        (try! (validate-appeal-timestamp block-height))
        (map-set appeals verification-id
          {
            appellant: tx-sender,
            reason: reason,
            additional-evidence-hash: additional-evidence-hash,
            timestamp: block-height
          })
        (map-set verifications verification-id
          (merge v {
            appeal-submitted: true,
            appeal-timestamp: (some block-height),
            status: "under-appeal"
          }))
        (print { event: "appeal-submitted", id: verification-id })
        (ok true))
      ERR-VERIFICATION-NOT-FOUND))
)

(define-public (arbitrate-verification (verification-id uint) (decision (string-ascii 50)) (reason (string-utf8 500)))
  (let ((verification (map-get? verifications verification-id)))
    (match verification v
      (begin
        (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
        (asserts! (or (is-eq (get status v) "disputed") (is-eq (get status v) "under-appeal")) ERR-INVALID_STATUS)
        (try! (validate-final-decision decision))
        (try! (validate-dispute-reason reason))
        (let ((new-resolution (some reason))
              (new-status "finalized")
              (transfer-ok (if (is-eq decision "approved")
                             (contract-call? .ownership-transfer initiate-transfer (get artifact-id v) (get claimant v))
                             (ok true))))
          (try! transfer-ok)
          (map-set verifications verification-id
            (merge v {
              status: new-status,
              end-timestamp: (some block-height),
              resolution: new-resolution,
              arbitrated: true,
              final-decision: (some decision)
            }))
          (print { event: "verification-arbitrated", id: verification-id, decision: decision })
          (ok true)))
      ERR-VERIFICATION-NOT-FOUND))
)

(define-public (update-verification-status (verification-id uint) (new-status (string-ascii 20)))
  (let ((verification (map-get? verifications verification-id)))
    (match verification v
      (begin
        (asserts! (is-eq tx-sender (var-get admin-principal)) ERR-NOT-AUTHORIZED)
        (try! (validate-status new-status))
        (map-set verifications verification-id (merge v { status: new-status }))
        (ok true))
      ERR-VERIFICATION-NOT-FOUND))
)

(define-public (check-verification-status (id uint))
  (let ((v (map-get? verifications id)))
    (match v info (ok (get status info)) ERR-VERIFICATION-NOT-FOUND))
)

(define-public (check-if-voted (verification-id uint) (verifier principal))
  (ok (is-some (map-get? votes { verification-id: verification-id, verifier: verifier })))
)

(define-public (get-vote-counts (id uint))
  (let ((v (map-get? verifications id)))
    (match v info
      (ok { yes: (get vote-count-yes info), no: (get vote-count-no info), total: (get total-votes info) })
      ERR-VERIFICATION-NOT-FOUND))
)