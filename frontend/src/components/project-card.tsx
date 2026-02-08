'use client';

import Link from 'next/link';
import { FolderOpen } from 'lucide-react';
import type { Project } from '@/lib/types';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface ProjectCardProps {
  project: Project;
}

export function ProjectCard({ project }: ProjectCardProps) {
  const truncatedDescription =
    project.description && project.description.length > 100
      ? project.description.slice(0, 100) + '...'
      : project.description;

  return (
    <Link href={`/projects/${project.id}`} className="group block">
      <Card className="transition-colors hover:border-primary/30 hover:shadow-md">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-md bg-primary/10">
                <FolderOpen className="size-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base group-hover:text-primary transition-colors">
                  {project.name}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-1">
                  Created {formatDate(project.createdAt)}
                </p>
              </div>
            </div>
            <Badge variant={project.isActive ? 'default' : 'secondary'}>
              {project.isActive ? 'Active' : 'Inactive'}
            </Badge>
          </div>
          {truncatedDescription && (
            <CardDescription className="mt-2 line-clamp-2">
              {truncatedDescription}
            </CardDescription>
          )}
        </CardHeader>
      </Card>
    </Link>
  );
}
