export const toBTC = (value: number): number => {
  return value / 100_000_000;
};

export const toSats = (value: number): number => {
  return value * 100_000_000;
};

export interface InscriptionData {
  op: string;
  tick: string;
  amt?: string;
  lim?: string;
  decimal?: string;
  max?: string;
  minted?: string;
}

export interface TransferableInscription {
  data: InscriptionData;
  inscriptionNumber: number;
  inscriptionId: string;
  satoshi: number;
  confirmations: number;
}

export interface UserBRC20Data {
  ticker: string;
  overallBalance: string;
  transferableBalance: string;
  availableBalance: string;
  availableBalanceSafe: string;
  availableBalanceUnSafe: string;
  transferableCount: number;
  transferableInscriptions: TransferableInscription[];
  historyCount: number;
  historyInscriptions: TransferableInscription[];
}

export interface BRC20Info {
  ticker: string;
  holdersCount: number;
  historyCount: number;
  inscriptionNumber: number;
  inscriptionId: string;
  max: string;
  limit: string;
  minted: string;
  totalMinted: string;
  confirmedMinted: string;
  confirmedMinted1h: string;
  confirmedMinted24h: string;
  mintTimes: number;
  decimal: number;
  creator: string;
  txid: string;
  deployHeight: number;
  deployBlocktime: number;
  completeHeight: number;
  completeBlocktime: number;
  inscriptionNumberStart: number;
  inscriptionNumberEnd: number;
}
