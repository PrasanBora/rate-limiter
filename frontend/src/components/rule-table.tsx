'use client';

import { useState } from 'react';
import Link from 'next/link';
import { toast } from 'sonner';
import { Pencil, Trash2 } from 'lucide-react';
import { api } from '@/lib/api-client';
import type { Rule } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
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

function formatRate(maxTokens: number, refillIntervalMs: number): string {
  const seconds = refillIntervalMs / 1000;
  return `${maxTokens} / ${seconds}s`;
}

const matchSourceLabels: Record<string, string> = {
  ip: 'IP',
  user_id: 'User ID',
  ip_user: 'IP + User',
  global: 'Global',
};

interface RuleTableProps {
  projectId: string;
  rules: Rule[];
  onRefresh: () => void;
}

export function RuleTable({ projectId, rules, onRefresh }: RuleTableProps) {
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingIds, setTogglingIds] = useState<Set<string>>(new Set());

  const handleToggleEnabled = async (rule: Rule) => {
    setTogglingIds((prev) => new Set(prev).add(rule.id));
    try {
      await api.patch(`/v1/projects/${projectId}/rules/${rule.id}`, {
        isEnabled: !rule.isEnabled,
      });
      onRefresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to update rule';
      toast.error(message);
    } finally {
      setTogglingIds((prev) => {
        const next = new Set(prev);
        next.delete(rule.id);
        return next;
      });
    }
  };

  const handleDelete = async (ruleId: string) => {
    setIsDeleting(true);
    try {
      await api.delete(`/v1/projects/${projectId}/rules/${ruleId}`);
      toast.success('Rule deleted');
      onRefresh();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to delete rule';
      toast.error(message);
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
    }
  };

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Route Pattern</TableHead>
            <TableHead>Method</TableHead>
            <TableHead>Match Source</TableHead>
            <TableHead>Rate</TableHead>
            <TableHead>Enabled</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rules.map((rule) => (
            <TableRow key={rule.id}>
              <TableCell className="font-medium">{rule.name}</TableCell>
              <TableCell className="font-mono text-sm">
                {rule.routePattern}
              </TableCell>
              <TableCell>{rule.httpMethod}</TableCell>
              <TableCell>
                {matchSourceLabels[rule.matchSource] ?? rule.matchSource}
              </TableCell>
              <TableCell>
                {formatRate(rule.maxTokens, rule.refillIntervalMs)}
              </TableCell>
              <TableCell>
                <Switch
                  checked={rule.isEnabled}
                  disabled={togglingIds.has(rule.id)}
                  onCheckedChange={() => handleToggleEnabled(rule)}
                  size="sm"
                />
              </TableCell>
              <TableCell className="text-right">
                <div className="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="sm" asChild>
                    <Link
                      href={`/projects/${projectId}/rules/${rule.id}/edit`}
                    >
                      <Pencil className="size-4" />
                      Edit
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteConfirmId(rule.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                    Delete
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteConfirmId}
        onOpenChange={(open) => {
          if (!open) setDeleteConfirmId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Rule</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this rule? This action cannot be
              undone and will immediately affect rate limiting behavior.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteConfirmId(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                deleteConfirmId && handleDelete(deleteConfirmId)
              }
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Rule'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
