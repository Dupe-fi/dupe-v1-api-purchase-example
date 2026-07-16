import {
  assertIsSendableTransaction,
  createKeyPairFromBytes,
  createKeyPairFromPrivateKeyBytes,
  createSolanaRpc,
  createSolanaRpcSubscriptions,
  getAddressFromPublicKey,
  getBase58Encoder,
  getBase64Encoder,
  getSignatureFromTransaction,
  getTransactionDecoder,
  sendAndConfirmTransactionFactory,
  signTransaction,
} from "@solana/kit";

const DUPE_API_URL = "https://dupe.fi/api/v1";

type InitiateData = {
  transaction: string;
  reference: string;
  amount: number;
  lastValidBlockHeight: number;
};

type ExecuteData = {
  message: string;
  signature: string;
  trades: Array<{
    id: string;
    listing_id: string;
    price: number;
    created_at: string;
    updated_at: string;
    buyer_steamid: string;
    status: string;
    category: string;
    buyer_link: string | null;
    buyer_is_anon: boolean;
    gifted_item: boolean;
    delivery_steamid: string | null;
    delivery_trade_url: string | null;
  }>;
};

type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};

function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing ${name} in .env`);
  return value;
}

// Loads the Solana wallet from the private key ENV variable.
async function loadWallet(privateKey: string): Promise<CryptoKeyPair> {
  const bytes = privateKey.startsWith("[")
    ? Uint8Array.from(JSON.parse(privateKey) as number[])
    : getBase58Encoder().encode(privateKey);

  if (bytes.length === 32) return createKeyPairFromPrivateKeyBytes(bytes);
  if (bytes.length === 64) return createKeyPairFromBytes(bytes);

  throw new Error("WALLET_PRIVATE_KEY must contain 32 or 64 bytes");
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${DUPE_API_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env("DUPE_API_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as ApiResponse<T>;

  if (!response.ok || !result.success || !result.data) {
    throw new Error(result.error ?? `Dupe API request failed (${response.status})`);
  }

  return result.data;
}

function websocketUrl(rpcUrl: string): string {
  const url = new URL(rpcUrl);
  if (url.protocol === "https:") url.protocol = "wss:";
  else if (url.protocol === "http:") url.protocol = "ws:";
  else throw new Error("SOLANA_RPC_URL must use http or https");
  return url.toString();
}

async function purchase() {
  const walletAddress = env("WALLET_ADDRESS");
  const wallet = await loadWallet(env("WALLET_PRIVATE_KEY"));
  const rpcUrl = env("SOLANA_RPC_URL");
  const deliveryTradeUrl = process.env.DELIVERY_TRADE_URL?.trim();

  if ((await getAddressFromPublicKey(wallet.publicKey)) !== walletAddress) {
    throw new Error("WALLET_ADDRESS does not match WALLET_PRIVATE_KEY");
  }

  console.log("Initiating purchase...");
  // We request to purchase the listing and Dupe builds the USDC transaction and binds it to a short-lived reference.
  const initiated = await post<InitiateData>("/buy/initiate", {
    wallet: walletAddress,
    items: [{ id: env("DUPE_LISTING_ID_TO_PURCHASE") }],
    ...(deliveryTradeUrl ? { delivery_trade_url: deliveryTradeUrl } : {}),
  });

  console.log(`Payment amount: ${initiated.amount} USDC`);

  const rpc = createSolanaRpc(rpcUrl);
  const rpcSubscriptions = createSolanaRpcSubscriptions(
    websocketUrl(rpcUrl),
  );

  const decodedTransaction = getTransactionDecoder().decode(
    getBase64Encoder().encode(initiated.transaction),
  );

  const transaction = {
    ...decodedTransaction,
    lifetimeConstraint: {
      lastValidBlockHeight: BigInt(initiated.lastValidBlockHeight),
    },
  };

  // We sign the transaction with our wallet.
  const signedTransaction = await signTransaction([wallet], transaction);
  assertIsSendableTransaction(signedTransaction);
  const signature = getSignatureFromTransaction(signedTransaction);

  console.log("Sending payment...");
  const sendAndConfirmTransaction = sendAndConfirmTransactionFactory({
    rpc,
    rpcSubscriptions,
  }); // We send the transaction to the Solana network.
  await sendAndConfirmTransaction(signedTransaction, {
    commitment: "confirmed",
  });

  console.log(`Payment confirmed: ${signature}`);
  console.log("Executing purchase...");

  // Dupe verifies the payment on the Solana network and creates the marketplace trade.
  const executed = await post<ExecuteData>("/buy/execute", {
    signature,
    reference: initiated.reference,
  });

  console.log("Purchase successful:");
  console.log(JSON.stringify({ success: true, data: executed }, null, 2));
}

purchase().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
