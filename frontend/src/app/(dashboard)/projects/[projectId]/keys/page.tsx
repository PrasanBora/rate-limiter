'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { KeyRound, Plus, Loader2 } from 'lucide-react';
import { useApiKeys } from '@/hooks/use-api-keys';
import { Button } from '@/components/ui/button';
import { ApiKeyTable } from '@/components/api-key-table';
import { CreateKeyDialog } from '@/components/create-key-dialog';

export default function ApiKeysPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const { keys, isLoading, error, refresh } = useApiKeys(projectId);
  const [dialogOpen, setDialogOpen] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">API Keys</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage API keys for authenticating requests to this project.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="size-4" />
          Create Key
        </Button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <p className="text-destructive text-sm">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={refresh}>
            Try again
          </Button>
        </div>
      ) : keys.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <KeyRound className="size-10 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No API keys yet</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            Create your first API key to start making authenticated requests.
          </p>
          <Button className="mt-4" onClick={() => setDialogOpen(true)}>
            <Plus className="size-4" />
            Create Key
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border">
          <ApiKeyTable
            projectId={projectId}
            keys={keys}
            onRefresh={refresh}
          />
        </div>
      )}

      {/* Create Key Dialog */}
      <CreateKeyDialog
        projectId={projectId}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSuccess={refresh}
      />
    </div>
  );
}
