'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ShieldCheck, Plus, Loader2 } from 'lucide-react';
import { useRules } from '@/hooks/use-rules';
import { Button } from '@/components/ui/button';
import { RuleTable } from '@/components/rule-table';

export default function RulesPage() {
  const params = useParams<{ projectId: string }>();
  const projectId = params.projectId;
  const { rules, isLoading, error, refresh } = useRules(projectId);

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Rules</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Configure rate limiting rules for this project.
          </p>
        </div>
        <Button asChild>
          <Link href={`/projects/${projectId}/rules/new`}>
            <Plus className="size-4" />
            New Rule
          </Link>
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
      ) : rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-12">
          <ShieldCheck className="size-10 text-muted-foreground" />
          <h3 className="mt-4 text-lg font-medium">No rules yet</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            Create your first rate limiting rule to protect your API endpoints.
          </p>
          <Button className="mt-4" asChild>
            <Link href={`/projects/${projectId}/rules/new`}>
              <Plus className="size-4" />
              New Rule
            </Link>
          </Button>
        </div>
      ) : (
        <div className="rounded-lg border">
          <RuleTable
            projectId={projectId}
            rules={rules}
            onRefresh={refresh}
          />
        </div>
      )}
    </div>
  );
}
