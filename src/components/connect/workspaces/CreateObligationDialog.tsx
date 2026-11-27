import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useRequests } from "@/components/connect/RequestContext";
import { ObligationFields } from "./ObligationDetailWorkspace";
import { obligationErrors, saveObligation, type ObligationRecord } from "@/data/contracts";

export function CreateObligationDialog({ value, contracts, locked = false, onClose, onCreated }: {
  value: ObligationRecord | null;
  contracts: ObligationRecord["contract"][];
  locked?: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const { saveTrackedObligation } = useRequests();
  const [draft, setDraft] = useState(value);
  const [errors, setErrors] = useState<string[]>([]);
  return <Dialog open={!!value} onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
      <DialogTitle>New obligation</DialogTitle>
      <DialogDescription>Contract commitment · retained in this session only.</DialogDescription>
      {draft && <>
        <ObligationFields value={draft} onChange={setDraft} contracts={contracts} locked={locked} />
        {errors.length > 0 && <p role="alert" className="text-sm text-unfavorable">{errors.join(" ")}</p>}
        <Button onClick={() => {
          const saved = saveObligation(draft);
          if (!saved) { setErrors(obligationErrors(draft)); return; }
          saveTrackedObligation(saved);
          onClose();
          onCreated(saved.id);
        }}>Create obligation</Button>
      </>}
    </DialogContent>
  </Dialog>;
}