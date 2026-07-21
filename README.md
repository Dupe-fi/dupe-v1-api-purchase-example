# Dupe V1 API purchase example

Example showing how to use Dupe V1 API to purchase a marketplace listing:

Flow:
1. Initiate a buy transaction with the Dupe V1 API.
2. Sign and submit the USDC transaction on Solana.
3. Execute the purchase with the confirmed transaction signature.

## Setup

The wallet linked to your Dupe API account needs enough USDC for the item and a small amount of SOL for the network fee. Dupe resolves this wallet from your API key, while the example uses its private key locally to sign the returned transaction.

You can either use a Dupe Embedded Wallet or a regular Solana Wallet private key. If your account is using a Dupe Embedded Wallet, you can export the private key from the Dupe wallet interface:

![Exporting a Dupe Embedded Wallet private key](./images/Dupe-Wallet-Export.png)

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

```env
WALLET_PRIVATE_KEY=your_solana_wallet_private_key
DUPE_API_KEY=your_dupe_api_key
SOLANA_RPC_URL=your_solana_rpc_url
DUPE_LISTING_ID_TO_PURCHASE=the_listing_id
DELIVERY_TRADE_URL=
```

`SOLANA_RPC_URL` must be a Solana HTTP endpoint with WebSocket support at the matching `ws://` or `wss://` URL. You can get a free RPC from [Helius](https://www.helius.dev/).

`WALLET_PRIVATE_KEY` may be a base58 secret key or a JSON byte array. Always keep your private key private.

To deliver the item to a different Steam account, set `DELIVERY_TRADE_URL` to that account's Steam trade URL. Leave it empty for normal delivery to your linked Steam account.

## Run the example

```bash
npm run purchase
```

## Example Response:

```
Initiating purchase...
Payment amount: 1.32 USDC
Sending payment...
Payment confirmed: 5mHfCCme82Dtk1SgaF1gKGVhyNcS3RYDnJrGNfrrzAVFg2JE7pNKsKQTV1Q1jXuW5759aegkE7c7JxvrRqqLg7kj
Executing purchase...
Purchase successful:
{
  "success": true,
  "data": {
    "message": "You have successfully initialised the trade offer",
    "signature": "5mHfCCme82Dtk1SgaF1gKGVhyNcS3RYDnJrGNfrrzAVFg2JE7pNKsKQTV1Q1jXuW5759aegkE7c7JxvrRqqLg7kj",
    "trades": [
      {
        "id": "cb71d9d9-19d1-43ca-86ef-ac0ab32542fb",
        "listing_id": "e1728a7f-67a5-41bd-90d5-e9b1cffbf9ba",
        "price": 1.32,
        "created_at": "2026-07-16T21:18:02.929547+00:00",
        "updated_at": "2026-07-16T21:18:02.929547+00:00",
        "buyer_steamid": "76561198119723124",
        "status": "ACCEPT_PURCHASE_REQUEST",
        "buyer_link": "https://steamcommunity.com/tradeoffer/new/?partner=256281879&token=NkvrhTzc",
        "buyer_is_anon": false,
        "category": "REQUEST",
        "gifted_item": true,
        "delivery_steamid": "76561198216547608",
        "delivery_trade_url": "https://steamcommunity.com/tradeoffer/new/?partner=256281879&token=NkvrhTzc"
      }
    ]
  }
}
```
