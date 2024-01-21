import { useEffect, useState } from "react";
import ECPairFactory from 'ecpair';
import * as ecc from 'tiny-secp256k1';
import { Buffer } from 'buffer';
window.Buffer = Buffer

const useBitcoin = () => {
  const [bitcoin, setBitcoin] = useState<any>(null);
  const [wallet, setWallet] = useState<any>(null);

  console.log(wallet)

  useEffect(() => {
    const script = document.createElement('script');
    script.src = "bitcoinjs-lib.js";
    script.async = false;
    script.onload = () => {
      console.log("bitcoin loaded")
      const bit = (window as any).bitcoin;
      setBitcoin(bit)
    }
    document.body.appendChild(script);
    return () => {
      document.body.removeChild(script);
    }
  }, [])

  useEffect(() => {
    console.log(bitcoin)
    if (!bitcoin) return;
    const ECPair = ECPairFactory(ecc);
    const keyPair = ECPair.makeRandom();
    console.log(keyPair)
    const { address } = bitcoin.payments.p2pkh({ pubkey: keyPair.publicKey });
    console.log(address)
    
    setWallet({
      address,
      publicKey: keyPair.publicKey,
      privateKey: keyPair.privateKey,
    });
  }, [bitcoin]);

  return { wallet };
};

export default useBitcoin;
