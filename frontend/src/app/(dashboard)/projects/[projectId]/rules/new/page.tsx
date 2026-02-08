'use client';

import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { RuleForm } from '@/components/rule-form';

export default function NewRulePage() {
  const params = useParams<{ projectId: string }>();
  const router = useRouter();
  const projectId = params.projectId;

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" asChild>
          <Link href={`/projects/${projectId}/rules`}>
            <ArrowLeft className="size-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create Rule
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Define a new rate limiting rule for this project.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-2xl">
        <RuleForm
          projectId={projectId}
          onSuccess={() => router.push(`/projects/${projectId}/rules`)}
        />
      </div>
    </div>
  );
}
