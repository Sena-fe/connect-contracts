export type ContractCreationStarter =
  | { kind: 'copy'; contractId: string }
  | { kind: 'upload'; file: globalThis.File };

let pendingStarter: ContractCreationStarter | null = null;

export function stageContractCreation(starter: ContractCreationStarter) {
  pendingStarter = starter;
}

export function consumeContractCreation(): ContractCreationStarter | null {
  const starter = pendingStarter;
  pendingStarter = null;
  return starter;
}
