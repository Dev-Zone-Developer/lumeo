"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";

export function DeleteConfirmation({
  open,
  onOpenChange,
  title,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  onConfirm: () => Promise<string | null>; // returns an error message, or null on success
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (busy) return;
        setError(null);
        onOpenChange(o);
      }}
    >
      <DialogContent>
        <DialogTitle>Delete this video?</DialogTitle>
        <DialogDescription>
          “{title}” and its video file and thumbnail will be permanently removed from the server. This can&apos;t be undone.
        </DialogDescription>
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={busy}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            variant="destructive"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const err = await onConfirm();
              setBusy(false);
              if (err) setError(err);
              else onOpenChange(false);
            }}
          >
            {busy && <Loader2 className="animate-spin" />} Delete video
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
