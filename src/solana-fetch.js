import { createSolanaRpc, devnet, address } from "@solana/kit";

const rpc = createSolanaRpc(devnet("https://api.devnet.solana.com"));

function timeAgo(date) {
    const now = new Date();
    const secondsAgo = Math.floor((now - date) / 1000);

    let timeAgo = '';
    if (secondsAgo < 60) {
        timeAgo = `${secondsAgo} seconds ago`;
    } else if (secondsAgo < 3600) {
        timeAgo = `${Math.floor(secondsAgo / 60)} minutes ago`;
    } else if (secondsAgo < 86400) {
        timeAgo = `${Math.floor(secondsAgo / 3600)} hours ago`;
    } else {
        timeAgo = `${Math.floor(secondsAgo / 86400)} days ago`;
    }

    return timeAgo;
}

async function fetchWalletData(address) {
    try {
        const accountInfo = await rpc.getAccountInfo(address).send();
        // console.log(accountInfo);
        
        const balanceInsol = getBalanceInSol(accountInfo.value.lamports);
        const txns = await rpc.getSignaturesForAddress(address, { limit: 10 }).send();
        const lastTxnTime = txns[0]?.blockTime ? new Date(Number(txns[0].blockTime) * 1000).toISOString() : null;
        // console.log("Fetched transactions length:", txns.length);
        return {
            address,
            balance: balanceInsol,
            balanceUsd: null,                                    // or "$123.45"
            txnCount: null,
            lastActivity: lastTxnTime,
            accountType: accountInfo.value.executable ? 'program' : 'wallet',
            hasMore: txns.length === 10, // Assuming if we fetched 10 transactions, there might be more
            transactions: txns.map(tx => ({
                signature: tx.signature,
                status: tx.meta?.err ? 'fail' : 'success',
                type: null,
                fee: null,
                timestamp: tx.blockTime ? new Date(Number(tx.blockTime) * 1000).toISOString() : null,
                timeAgo: tx.blockTime ? timeAgo(new Date(Number(tx.blockTime) * 1000)) : null,
            })),
        }
    } catch (error) {
        console.error("Error fetching wallet data:", error);
        throw error;
    }
}

async function reFetchTransactions(address, beforeSignature = null) {
    try {
        const txns = await rpc.getSignaturesForAddress(address, { limit: 10, before: beforeSignature }).send();
        return txns.map(tx => ({
            signature: tx.signature,
            status: tx.meta?.err ? 'fail' : 'success',
            type: null,
            fee: null,
            timestamp: tx.blockTime ? new Date(Number(tx.blockTime) * 1000).toISOString() : null,
            timeAgo: tx.blockTime ? timeAgo(new Date(Number(tx.blockTime) * 1000)) : null,
        }));
    } catch (error) {
        console.error("Error re-fetching transactions:", error);
        throw error;
    }
}

function getBalanceInSol(balanceInLamports) {
    const balanceInSol = Number(balanceInLamports) / 1_000_000_000;
    return balanceInSol;
}

export { fetchWalletData, reFetchTransactions };