'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { RotateCw, Trash2, Copy, Check, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api-client';
import type { ApiKey, ApiKeyCreateResponse } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

function formatDate(dateString: string | null): string {
  if (!dateString) return '--';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface ApiKeyTableProps {
  projectId: string;
  keys: ApiKey[];
  onRefresh: () => void;
}

export function ApiKeyTable({ projectId, keys, onRefresh }: ApiKeyTableProps) {
  const [revokeConfirmId, setRevokeConfirmId] = useState<string | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [rotatedKey, setRotatedKey] = useState<ApiKeyCreateResponse | null>(
    null
  );
  const [isRotating, setIsRotating] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleRevoke = async (keyId: string) => {
    setIsRevoking(true);
    try {
      await api.delete(`/v1/projects/${projectId}/keys/${keyId}`);
      toast.success('API key revoked');
      onRefresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to revoke API key';
      toast.error(message);
    } finally {
      setIsRevoking(false);
      setRevokeConfirmId(null);
    }
  };

  const handleRotate = async (keyId: string) => {
    setIsRotating(keyId);
    try {
      const result = await api.post<ApiKeyCreateResponse>(
        `/v1/projects/${projectId}/keys/${keyId}/rotate`
      );
      setRotatedKey(result);
      onRefresh();
      toast.success('API key rotated successfully');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to rotate API key';
      toast.error(message);
    } finally {
      setIsRotating(null);
    }
  };

  const handleCopy = async () => {
    if (!rotatedKey) return;
    try {
      await navigator.clipboard.writeText(rotatedKey.key);
      setCopied(true);
      toast.success('API key copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Failed to copy to clipboard');
    }
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Key Prefix</TableHead>
            <TableHead>Label</TableHead>
            <TableHead>Created</TableHead>
            <TableHead>Last Used</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {keys.map((key) => {
            const isRevoked = !!key.revokedAt;
            return (
              <TableRow key={key.id}>
                <TableCell className="font-mono text-sm">
                  {key.keyPrefix}...
                </TableCell>
                <TableCell>{key.label || '--'}</TableCell>
                <TableCell>{formatDate(key.createdAt)}</TableCell>
                <TableCell>{formatDate(key.lastUsedAt)}</TableCell>
                <TableCell>
                  {isRevoked ? (
                    <Badge variant="destructive">Revoked</Badge>
                  ) : (
                    <Badge className="bg-emerald-600 hover:bg-emerald-600/90 text-white">
                      Active
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isRevoked || isRotating === key.id}
                      onClick={() => handleRotate(key.id)}
                    >
                      <RotateCw
                        className={`size-4 ${isRotating === key.id ? 'animate-spin' : ''}`}
                      />
                      Rotate
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isRevoked}
                      onClick={() => setRevokeConfirmId(key.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                      Revoke
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      {/* Revoke confirmation dialog */}
      <Dialog
        open={!!revokeConfirmId}
        onOpenChange={(open) => {
          if (!open) setRevokeConfirmId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Revoke API Key</DialogTitle>
            <DialogDescription>
              Are you sure you want to revoke this API key? Any applications
              using this key will immediately lose access. This action cannot be
              undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRevokeConfirmId(null)}
              disabled={isRevoking}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => revokeConfirmId && handleRevoke(revokeConfirmId)}
              disabled={isRevoking}
            >
              {isRevoking ? 'Revoking...' : 'Revoke Key'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Rotated key display dialog */}
      <Dialog
        open={!!rotatedKey}
        onOpenChange={(open) => {
          if (!open) {
            setRotatedKey(null);
            setCopied(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Key Rotated</DialogTitle>
            <DialogDescription>
              Your API key has been rotated. The old key is now invalid. Copy the
              new key below.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label>New API Key</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={rotatedKey?.key ?? ''}
                  className="font-mono text-sm"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                >
                  {copied ? (
                    <Check className="size-4" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-md border border-yellow-500/30 bg-yellow-500/10 p-3">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-yellow-600 dark:text-yellow-400" />
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                This key will only be shown once. Copy it now.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => {
                setRotatedKey(null);
                setCopied(false);
              }}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
