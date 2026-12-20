"use client";

/**
 * TransferSongButton — transfers a minted song's on-chain token to another
 * Stellar address (#291). Mints already exist (`MintSongButton.tsx`); this
 * drives the equivalent prepare → sign → submit flow for `transfer_song`
 * (see `services/onchainService.ts` and
 * docs/adr/0002-soroban-prepare-sign-submit-split.md), gated on the song
 * already having a `tokenId` — i.e. already minted.
 */

import { useStellarWallet } from "./useStellarWallet";
import useOnchainServices from "@/services/onchainService";
import ConnectStellarWalletButton from "./ConnectStellarWalletButton";
import { analytics } from "@/lib/analytics";
import { toast } from "sonner";
import {
  classifyFreighterError,
  isFreighterAvailable,
  signTransactionXdr,
  type FreighterRecoveryState,
} from "@/lib/freighter";
import { useEstimatedFee } from "@/hooks/useEstimatedFee";
import EstimatedFeeNotice from "./EstimatedFeeNotice";
import { useState, useEffect, useRef } from "react";
import { Loader2, Check, AlertCircle, Copy } from "lucide-react";
import { ApiEnvelope, SubmitSongTransferResponse } from "@/types/api";
import { featureFlags } from "@/lib/featureFlags";
import { translateContractError } from "@/lib/contractErrors";
import { useTransactionStatus } from "@/hooks/useTransactionStatus";
import { transactionStorageKey } from "@/lib/transactionStatus";
import { getActiveNetworkId } from "@/lib/stellarNetwork";
import { explorerTxUrl } from "@/lib/horizon";
import FreighterRecoveryNotice from "./FreighterRecoveryNotice";
import { useTransactionSignReview } from "./TransactionSignReview";
import { validateStellarPublicKey } from "@/utils/stellarAddress";

interface TransferSongButtonProps {
  songId: string;
}

type TransferStatus =
  | "idle"
  | "not_installed"
  | "preparing"
  | "awaiting_signature"
  | "submitting"
  | "pending"
  | "success"
  | "rejected"
  | "timeout"
  | "failed";

const COOLDOWN_DURATION = 5;

interface TransferSubmission {
  signedXdr: string;
  idempotencyKey: string;
}

export default function TransferSongButton({ songId }: TransferSongButtonProps) {
  const { address } = useStellarWallet();
  const { usePrepareSongTransfer, useSubmitSongTransfer } = useOnchainServices();
  const { requestReview, reviewDialog } = useTransactionSignReview();
  const prepareMutation = usePrepareSongTransfer(songId);
  const submitMutation = useSubmitSongTransfer(songId);
  const fee = useEstimatedFee();
  const gasEstimate = fee.estimate ?? "unavailable";
  const canSubmit = !fee.isLoading && !fee.error && fee.estimate !== null;
  const transaction = useTransactionStatus(
    transactionStorageKey("transfer", `${getActiveNetworkId()}:${songId}`)
  );

  const [toAddress, setToAddress] = useState("");
  const [status, setStatus] = useState<TransferStatus>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [freighterFailure, setFreighterFailure] = useState<FreighterRecoveryState | null>(null);
  const [freighterFailureMessage, setFreighterFailureMessage] = useState("");
  const [txHash, setTxHash] = useState("");
  const [cooldownActive, setCooldownActive] = useState(false);
  const [cooldownRemaining, setCooldownRemaining] = useState(COOLDOWN_DURATION);
  const [copied, setCopied] = useState(false);
  const submitLock = useRef(false);
  const pendingSubmission = useRef<TransferSubmission | null>(null);

  const addressValidation = validateStellarPublicKey(toAddress);
  const trimmedAddress = addressValidation.valid ? addressValidation.normalized : toAddress.trim();
  const isValidAddress = addressValidation.valid;
  const isSelfTransfer = isValidAddress && trimmedAddress === address;

  const isBusy =
    prepareMutation.isPending ||
    submitMutation.isPending ||
    ["preparing", "awaiting_signature", "submitting"].includes(status) ||
    status === "pending" ||
    !transaction.isReady ||
    cooldownActive;

  useEffect(() => {
    const tracked = transaction.record;
    if (!transaction.isReady || !tracked) return;
    setTxHash(tracked.txHash);
    if (tracked.status === "pending") setStatus("pending");
    if (tracked.status === "confirmed") {
      if (status === "pending") {
        analytics.mintSucceeded({
          songId,
          txHash: tracked.txHash,
          tokenId: tracked.toAddress ?? "",
        });
        toast.success("Song transferred!");
        setCooldownActive(true);
        setCooldownRemaining(COOLDOWN_DURATION);
      }
      setStatus("success");
    }
    if (tracked.status === "failed") {
      setErrorMsg("The transaction failed on Stellar.");
      setStatus("failed");
    }
  }, [songId, status, transaction.isReady, transaction.record]);

  useEffect(() => {
    if (!cooldownActive) return;

    // Ticks itself via a self-rescheduling timeout (rather than depending on
    // `cooldownRemaining` and resetting state synchronously in the effect
    // body) so every state update here happens inside a callback, not
    // directly in the effect's synchronous execution.
    const timer = setTimeout(() => {
      setCooldownRemaining((prev) => {
        if (prev <= 1) {
          setCooldownActive(false);
          setStatus("idle");
          setTxHash("");
          setErrorMsg("");
          setToAddress("");
          return COOLDOWN_DURATION;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [cooldownActive, cooldownRemaining]);

  const submitSignedXdr = async (submission: TransferSubmission) => {
    setStatus("submitting");
    const result: ApiEnvelope<SubmitSongTransferResponse> =
      await submitMutation.mutateAsync(submission);
    const hash = result?.data?.txHash;
    if (!hash) throw new Error("The submit response did not include a transaction hash.");
    pendingSubmission.current = null;
    setTxHash(hash);
    transaction.track(hash, { toAddress: result.data.toAddress });
    setStatus("pending");
  };

  const handleTransfer = async () => {
    if (
      !address ||
      !isValidAddress ||
      isSelfTransfer ||
      !canSubmit ||
      !transaction.isReady ||
      transaction.record?.status === "pending" ||
      submitLock.current
    )
      return;
    submitLock.current = true;
    const available = await isFreighterAvailable();
    if (!available) {
      setFreighterFailure("missing");
      submitLock.current = false;
      return;
    }

    setStatus("preparing");
    setErrorMsg("");
    setFreighterFailure(null);
    setFreighterFailureMessage("");
    analytics.mintStarted({ songId, walletAddress: address });

    transaction.clear();
    try {
      const available = await isFreighterAvailable();
      if (!available) {
        setStatus("not_installed");
        return;
      }

      setStatus("preparing");
      setErrorMsg("");
      analytics.mintStarted({ songId, walletAddress: address });

      if (pendingSubmission.current) {
        await submitSignedXdr(pendingSubmission.current);
        return;
      }

      const prepared = await prepareMutation.mutateAsync({ toAddress: trimmedAddress });
      setStatus("idle");
      const approved = await requestReview({
        action: "Transfer song NFT",
        amount: "1 song NFT (no XLM transfer)",
        recipient: trimmedAddress,
        contract: "AudioBlocks Catalog contract",
        fee: `${gasEstimate} (estimated)`,
      });
      if (!approved) {
        setStatus("idle");
        return;
      }

      setStatus("awaiting_signature");
      let signedXdr: string;
      try {
        signedXdr = await signTransactionXdr(
          prepared.data.xdr,
          prepared.data.networkPassphrase,
          address
        );
      } catch (signErr: unknown) {
        const error = signErr as Error;
        if (
          error?.message?.toLowerCase().includes("rejected") ||
          error?.message?.toLowerCase().includes("user rejected")
        ) {
          setStatus("rejected");
          setFreighterFailure(classifyFreighterError(signErr));
          setFreighterFailureMessage(error.message);
          analytics.mintFailed({ songId, reason: "user rejected signature" });
          return;
        }
        throw error;
      }

      const submission: TransferSubmission = {
        signedXdr,
        idempotencyKey: crypto.randomUUID(),
      };
      pendingSubmission.current = submission;
      await submitSignedXdr(submission);
    } catch (err: unknown) {
      const recoveryState = classifyFreighterError(err);
      if (recoveryState !== "other") {
        setFreighterFailure(recoveryState);
        setFreighterFailureMessage((err as Error).message);
        setStatus(recoveryState === "rejected" ? "rejected" : "failed");
        analytics.mintFailed({ songId, reason: (err as Error).message });
        return;
      }
      const contractError = translateContractError(err);
      const error = err as Error;
      const reason = contractError.message || error?.message || "unknown";
      analytics.mintFailed({ songId, reason });

      if (contractError.category === "network" || reason.toLowerCase().includes("timeout")) {
        setStatus("timeout");
      } else {
        setStatus("failed");
      }
      setErrorMsg(reason);
      if (contractError.category !== "network" && !reason.toLowerCase().includes("timeout")) {
        pendingSubmission.current = null;
      }
    } finally {
      submitLock.current = false;
    }
  };

  const handleCopyRecipient = async () => {
    if (!trimmedAddress) return;
    try {
      await navigator.clipboard.writeText(trimmedAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  if (!address) {
    return <ConnectStellarWalletButton />;
  }

  if (freighterFailure && freighterFailure !== "other") {
    return (
      <FreighterRecoveryNotice
        state={freighterFailure}
        message={freighterFailureMessage || undefined}
        onRetry={handleTransfer}
      />
    );
  }

  if (status === "preparing") {
    return (
      <div className="flex flex-col gap-1">
        <div
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-blue-600/30 rounded-lg"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
          <span className="text-xs text-blue-400 font-medium">Preparing transfer...</span>
        </div>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "awaiting_signature") {
    return (
      <div className="flex flex-col gap-1">
        <div
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-yellow-600/30 rounded-lg"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-4 w-4 animate-spin text-yellow-500" />
          <span className="text-xs text-yellow-400 font-medium">Awaiting wallet signature...</span>
        </div>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "submitting") {
    return (
      <div className="flex flex-col gap-1">
        <div
          className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-purple-600/30 rounded-lg"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="h-4 w-4 animate-spin text-purple-500" />
          <span className="text-xs text-purple-400 font-medium">Broadcasting to network...</span>
        </div>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="flex flex-col gap-2 p-3 bg-zinc-900 border border-blue-600/30 rounded-lg">
        <p role="status" aria-live="polite" className="text-xs text-blue-400 font-medium">
          Confirming on Stellar...
        </p>
        {txHash && (
          <a
            href={explorerTxUrl(txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-gray-400 font-mono truncate underline w-fit"
          >
            View transaction
          </a>
        )}
        {transaction.error && (
          <p role="alert" className="text-[10px] text-yellow-400">
            Status check will retry automatically: {transaction.error}
          </p>
        )}
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "not_installed") {
    return (
      <div className="flex flex-col gap-2 p-3 bg-zinc-900 border border-yellow-600/30 rounded-lg">
        <p className="text-xs text-yellow-500 font-medium">Freighter wallet not detected.</p>
        <a
          href="https://www.freighter.app"
          target="_blank"
          rel="noopener noreferrer"
          className="text-center rounded-lg bg-yellow-600 hover:bg-yellow-700 text-white font-semibold px-4 py-1.5 transition-colors text-xs w-fit"
        >
          Install Freighter
        </a>
      </div>
    );
  }

  if (status === "rejected") {
    return (
      <div
        className="flex flex-col gap-2 p-3 bg-zinc-900 border border-red-600/30 rounded-lg"
        role="alert"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <p className="text-xs text-red-500 font-medium">Signature rejected by user.</p>
        </div>
        <button
          onClick={handleTransfer}
          disabled={!canSubmit}
          className="w-fit rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-semibold px-4 py-1.5 transition-colors text-xs"
        >
          Retry Signing
        </button>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "timeout") {
    return (
      <div
        className="flex flex-col gap-2 p-3 bg-zinc-900 border border-red-600/30 rounded-lg"
        role="alert"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <p className="text-xs text-red-500 font-medium">Request timed out or network error.</p>
        </div>
        <button
          onClick={handleTransfer}
          disabled={!canSubmit}
          className="w-fit rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-semibold px-4 py-1.5 transition-colors text-xs"
        >
          Retry Submission
        </button>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div
        className="flex flex-col gap-2 p-3 bg-zinc-900 border border-red-600/30 rounded-lg"
        role="alert"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <p className="text-xs text-red-500 font-medium">Transfer failed: {errorMsg}</p>
        </div>
        <button
          onClick={handleTransfer}
          disabled={!canSubmit}
          className="w-fit rounded-lg bg-pink-600 hover:bg-pink-700 text-white font-semibold px-4 py-1.5 transition-colors text-xs"
        >
          Retry Transfer
        </button>
        <EstimatedFeeNotice {...fee} />
      </div>
    );
  }

  if (status === "success") {
    return (
      <div
        className="flex flex-col gap-2 p-3 bg-zinc-900 border border-green-600/30 rounded-lg"
        role="status"
        aria-live="polite"
      >
        <div className="flex items-center gap-2">
          <Check className="h-4 w-4 text-green-500" />
          <p className="text-xs text-green-400 font-medium">Transferred successfully!</p>
        </div>
        {txHash && (
          <a
            href={explorerTxUrl(txHash)}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-gray-400 font-mono truncate underline w-fit"
          >
            View transaction
          </a>
        )}
        {cooldownActive && (
          <p className="text-[10px] text-gray-400">
            Cooldown: {cooldownRemaining}s — new transfer available shortly
          </p>
        )}
      </div>
    );
  }

  if (!featureFlags.enableSongTransfer) {
    return (
      <div
        className="flex flex-col gap-1"
        title="Song transfer is temporarily disabled pending backend contract relay support (#530)."
      >
        <button
          disabled
          aria-disabled="true"
          title="Song transfer is temporarily disabled pending backend contract relay support (#530)."
          className="opacity-60 cursor-not-allowed w-fit rounded-lg bg-[#2A2A2A] text-gray-400 font-semibold px-4 py-2 text-sm"
        >
          Transfer song (Disabled)
        </button>
        <p className="text-[10px] text-gray-400">
          Transfers are temporarily disabled pending backend contract relay support (#530).
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={`transfer-to-${songId}`} className="sr-only">
        Recipient Stellar address
      </label>
      <input
        id={`transfer-to-${songId}`}
        value={toAddress}
        onChange={(e) => setToAddress(e.target.value)}
        placeholder="Recipient G... address"
        aria-invalid={toAddress.length > 0 && !isValidAddress ? "true" : "false"}
        aria-describedby={`transfer-to-${songId}-error`}
        className="text-white placeholder:text-[#6F6F6F] focus:outline-none px-4 h-10 rounded-lg text-sm"
        style={{ background: "#FFFFFF0A", border: "1px solid #2A2A2A" }}
      />
      {toAddress.length > 0 && !addressValidation.valid && (
        <p id={`transfer-to-${songId}-error`} className="text-[10px] text-red-500" role="alert">
          {addressValidation.error}
        </p>
      )}
      {isSelfTransfer && (
        <p id={`transfer-to-${songId}-error`} className="text-[10px] text-red-500" role="alert">
          You can&apos;t transfer a song to your own wallet.
        </p>
      )}
      {isValidAddress && !isSelfTransfer && (
        <div className="p-3 bg-zinc-900 border border-zinc-700/60 rounded-lg flex flex-col gap-1.5 my-1">
          <p className="text-xs text-amber-400 font-medium">
            ⚠️ Transfers are permanent and irreversible.
          </p>
          <div className="flex items-center justify-between text-xs text-gray-300 bg-black/40 px-2 py-1.5 rounded">
            <span>
              Recipient:{" "}
              <span className="font-mono text-gray-200">
                {trimmedAddress.slice(0, 6)}...{trimmedAddress.slice(-4)}
              </span>
            </span>
            <button
              type="button"
              onClick={handleCopyRecipient}
              className="flex items-center gap-1 text-[11px] text-pink-400 hover:text-pink-300 font-semibold px-1.5 py-0.5 rounded transition-colors"
              aria-label="Copy recipient address"
            >
              <Copy size={12} aria-hidden="true" />
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
          </div>
        </div>
      )}
      <button
        onClick={handleTransfer}
        disabled={isBusy || !canSubmit || !isValidAddress || isSelfTransfer}
        className={`${isBusy || !canSubmit || !isValidAddress || isSelfTransfer ? "opacity-70 cursor-not-allowed" : ""} w-fit rounded-lg bg-[#D2045B] hover:bg-[#B8043F] text-white font-semibold px-4 py-2 transition-colors text-sm`}
      >
        Transfer song
      </button>
      <EstimatedFeeNotice {...fee} />
      <p className="text-[10px] text-gray-500">Est. gas: {gasEstimate}</p>
      {reviewDialog}
    </div>
  );
}

export { TransferSongButton };
